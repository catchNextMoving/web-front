import type { Page } from '../types'
import styles from './BusinessFooter.module.css'

const businessInfo = [
  { label: '상호명', value: '캐치넥스트트레이딩' },
  { label: '대표자', value: '심경보' },
  { label: '사업자등록번호', value: '474-10-03212' },
  { label: '통신판매업신고', value: '신고예정' },
  { label: '주소', value: '경기도 군포시 금산로39-2, 6동 B01호' },
  { label: '고객센터', value: '010-5134-2468' },
  { label: '이메일', value: 'wcwdfucode@gmail.com' },
  { label: '개인정보보호책임자', value: '심경보' },
]

export function BusinessFooter({
  onNavigate,
}: {
  onNavigate: (page: Page) => void
}) {
  return (
    <footer className={styles.footer} aria-label="사업자 정보">
      <strong className={styles.brand}>Catch Next Trading</strong>
      <dl className={styles.infoList}>
        {businessInfo.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.disclaimer}>
        본 서비스의 시장 데이터와 분석 결과는 투자 참고용이며, 투자 판단의 책임은 이용자에게 있습니다.
      </p>
      <p className={styles.copyright}>
        © 2026 Catch Next Trading Inc. All rights reserved.
      </p>
      <nav className={styles.links} aria-label="푸터 링크">
        <FooterLink label="이용약관" onNavigate={() => onNavigate('terms')} path="/terms" />
        <FooterLink label="개인정보처리방침" onNavigate={() => onNavigate('privacy')} path="/privacy" />
        <FooterLink label="환불정책" onNavigate={() => onNavigate('refundPolicy')} path="/refund-policy" />
        <a href="mailto:wcwdfucode@gmail.com">고객지원</a>
      </nav>
    </footer>
  )
}

function FooterLink({
  label,
  onNavigate,
  path,
}: {
  label: string
  onNavigate: () => void
  path: string
}) {
  return (
    <a
      href={path}
      onClick={(event) => {
        event.preventDefault()
        onNavigate()
      }}
    >
      {label}
    </a>
  )
}
