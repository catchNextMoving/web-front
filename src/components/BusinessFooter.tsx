import { Link } from 'react-router-dom'
import styles from './BusinessFooter.module.css'

const businessInfo = [
  { label: '상호명', value: '캐치넥스트트레이딩' },
  { label: '대표자', value: '심경보' },
  { label: '사업자등록번호', value: '474-10-03212' },
  { label: '통신판매업신고', value: '2026-경기군포-0401' },
  { label: '주소', value: '경기도 군포시 금산로 39-2 6동' },
  { label: '고객센터', value: '010-5134-2468' },
  { label: '이메일', value: 'wcwdfucode@gmail.com' },
  { label: '개인정보보호책임자', value: '심경보' },
]

export function BusinessFooter() {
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
        본 서비스는 사용자가 업로드한 차트 이미지와 유사한 과거 차트 구간을 검색하는 데이터 도구입니다. 특정 자산의 매수·매도 추천, 투자 자문, 수익 예측을 제공하지 않습니다.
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
