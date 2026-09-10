import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const normalize = (value) => value.replaceAll('\\', '/')
const domainOf = (file) => file.match(/^src\/modules\/([^/]+)\//)?.[1]
const publicEntry = /^src\/modules\/[^/]+\/(api|model|hooks|ui|messages)\.ts$/
const routeEntry = /^src\/modules\/[^/]+\/pages\/[^/]+Page\.tsx$/

export function boundaryViolation(from, to) {
  if (from.startsWith('src/shared/') && !to.startsWith('src/shared/')) {
    return 'shared must not depend on app or product modules'
  }
  const owner = domainOf(from)
  const target = domainOf(to)
  if (owner === 'search' && target === 'workspace') return 'search must not depend on workspace orchestration'
  if ((owner === 'auth' && target === 'identity') || (owner === 'identity' && target === 'auth')) {
    return 'app owns the connection between auth and identity, including subject mapping'
  }
  if (owner && to.startsWith('src/app/')) return 'product modules must not depend on app composition'
  if (target && owner !== target && !publicEntry.test(to)) {
    if (from === 'src/app/AppRoutes.tsx' && routeEntry.test(to)) return null
    return 'use a public domain entry point; route pages are only exposed to AppRoutes'
  }
  return null
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(file) : [file]
  })
}

export function inspectModuleBoundaries(root) {
  const violations = []
  const runtimeEdges = new Map()
  const files = walk(path.join(root, 'src')).filter((file) => /\.tsx?$/.test(file))
  for (const absolute of files) {
    const file = normalize(path.relative(root, absolute))
    const source = ts.createSourceFile(file, fs.readFileSync(absolute, 'utf8'), ts.ScriptTarget.Latest, true)
    const inspect = (specifier, runtime) => {
      if (!specifier.startsWith('.')) return
      const base = path.resolve(path.dirname(absolute), specifier)
      const target = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile())
      if (!target) {
        violations.push(`${file}: unresolved import ${specifier}`)
        return
      }
      const to = normalize(path.relative(root, target))
      const violation = boundaryViolation(file, to)
      if (violation) violations.push(`${file} -> ${to}: ${violation}`)
      const owner = domainOf(file)
      const destination = domainOf(to)
      if (runtime && owner && destination && owner !== destination) {
        if (!runtimeEdges.has(owner)) runtimeEdges.set(owner, new Set())
        runtimeEdges.get(owner).add(destination)
      }
    }
    const visit = (node) => {
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        const clause = node.importClause
        const named = clause?.namedBindings
        const onlyTypes = clause?.isTypeOnly || (named && ts.isNamedImports(named) && !clause.name && named.elements.every((entry) => entry.isTypeOnly))
        inspect(node.moduleSpecifier.text, !onlyTypes)
      } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
        const named = node.exportClause
        const onlyTypes = node.isTypeOnly || (named && ts.isNamedExports(named) && named.elements.every((entry) => entry.isTypeOnly))
        inspect(node.moduleSpecifier.text, !onlyTypes)
      } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && ts.isStringLiteral(node.arguments[0])) {
        inspect(node.arguments[0].text, true)
      } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) {
        inspect(node.argument.literal.text, false)
      } else if (ts.isModuleDeclaration(node) && ts.isStringLiteral(node.name)) {
        inspect(node.name.text, false)
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
  const visited = new Set()
  const visitDomain = (domain, chain) => {
    if (chain.includes(domain)) {
      violations.push(`runtime domain cycle: ${[...chain, domain].join(' -> ')}`)
      return
    }
    if (visited.has(domain)) return
    for (const dependency of runtimeEdges.get(domain) ?? []) visitDomain(dependency, [...chain, domain])
    visited.add(domain)
  }
  for (const domain of runtimeEdges.keys()) visitDomain(domain, [])
  return { files: files.length, violations, runtimeEdges }
}
