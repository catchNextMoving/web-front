import type { LocalizedMessages } from './schema'

export type WorkspaceMessageKey =
  | 'workspace.title'
  | 'workspace.subtitle'
  | 'workspace.history'
  | 'workspace.newSearch'
  | 'workspace.noHistory'
  | 'workspace.userRequest'
  | 'workspace.assistantResult'
  | 'workspace.readyTitle'
  | 'workspace.readyDescription'
  | 'workspace.composerPlaceholder'
  | 'workspace.attach'
  | 'workspace.send'
  | 'workspace.currentFile'

export const workspaceMessages: LocalizedMessages<WorkspaceMessageKey> = {
  ko: {
    'workspace.title': '차트 분석 워크스페이스',
    'workspace.subtitle': '이미지와 요청을 함께 보내고, 검색 이력과 결과를 한 화면에서 확인합니다.',
    'workspace.history': '검색 이력',
    'workspace.newSearch': '새 분석',
    'workspace.noHistory': '아직 저장된 검색 이력이 없습니다.',
    'workspace.userRequest': '사용자 요청',
    'workspace.assistantResult': '분석 결과',
    'workspace.readyTitle': '차트 이미지를 첨부하고 분석을 시작하세요',
    'workspace.readyDescription': '하단 입력창에서 이미지와 메모를 함께 보내면 유사 구간 결과가 여기에 표시됩니다.',
    'workspace.composerPlaceholder': '분석 요청을 입력하세요. 예: 최근 급등 이후 눌림목과 비슷한 구간을 찾아줘.',
    'workspace.attach': '이미지 첨부',
    'workspace.send': '보내기',
    'workspace.currentFile': '첨부 파일',
  },
  en: {
    'workspace.title': 'Chart analysis workspace',
    'workspace.subtitle': 'Send images and notes together, then review search history and results in one place.',
    'workspace.history': 'Search history',
    'workspace.newSearch': 'New analysis',
    'workspace.noHistory': 'No saved searches yet.',
    'workspace.userRequest': 'User request',
    'workspace.assistantResult': 'Analysis result',
    'workspace.readyTitle': 'Attach a chart image to start analysis',
    'workspace.readyDescription': 'Send an image and optional note from the composer below. Similar windows will appear here.',
    'workspace.composerPlaceholder': 'Describe what to search for. Example: find similar pullbacks after a sharp impulse move.',
    'workspace.attach': 'Attach image',
    'workspace.send': 'Send',
    'workspace.currentFile': 'Attached file',
  },
}

