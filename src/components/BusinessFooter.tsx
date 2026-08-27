import { Link } from 'react-router-dom'
import type { Translator } from '../types'
import styles from './BusinessFooter.module.css'

const businessInfo = [
  { label: '상호명', value: '캐치넥스트트레이딩' },
  { label: '대표자', value: '심경보' },
  { label: '사업자등록번호', value: '474-10-03212' },
  { label: '통신판매업신고', value: '2026-경기군포-0401' },
  { label: '주소', value: '경기도 군포시 금산로 39-2 6동' },
  { label: '고객센터', value: '070-8886-2468' },
  { label: '이메일', value: 'wcwdfucode@gmail.com' },
  { label: '개인정보보호책임자', value: '심경보' },
]

export function BusinessFooter({ t }: { t: Translator }) {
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
        {t('footer.disclaimer')}
      </p>
      <div className={styles.bottomBar}>
        <p className={styles.copyright}>
          © 2026 Catch Next Trading Inc. All rights reserved.
        </p>
        <nav className={styles.links} aria-label="푸터 링크">
          <Link to="/terms">이용약관</Link>
          <Link to="/privacy">개인정보처리방침</Link>
          <Link to="/refund-policy">환불정책</Link>
          <a href="mailto:wcwdfucode@gmail.com">고객지원</a>
        </nav>
      </div>
    </footer>
  )
}
