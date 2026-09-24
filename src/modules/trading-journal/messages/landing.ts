import type { LocalizedMessages } from '../../../shared/i18n/schema'

type JournalLandingMessageKey =
  | 'journal.landing.eyebrow'
  | 'journal.landing.hero.title'
  | 'journal.landing.hero.body'
  | 'journal.landing.hero.cta'
  | 'journal.landing.hero.explore'
  | 'journal.landing.hero.scope'
  | 'journal.landing.hero.visualTitle'
  | 'journal.landing.hero.previewAlt'
  | 'journal.landing.hero.previewPeriod'
  | 'journal.landing.hero.previewPosition'
  | 'journal.landing.hero.previewNote'
  | 'journal.landing.overview.eyebrow'
  | 'journal.landing.overview.title'
  | 'journal.landing.overview.body'
  | 'journal.landing.flow.title'
  | 'journal.landing.flow.body'
  | 'journal.landing.flow.inflow'
  | 'journal.landing.flow.outflow'
  | 'journal.landing.flow.net'
  | 'journal.landing.flow.chart'
  | 'journal.landing.calendar.title'
  | 'journal.landing.calendar.body'
  | 'journal.landing.calendar.total'
  | 'journal.landing.calendar.unit'
  | 'journal.landing.calendar.chart'
  | 'journal.landing.calendar.profit'
  | 'journal.landing.calendar.loss'
  | 'journal.landing.position.title'
  | 'journal.landing.position.eyebrow'
  | 'journal.landing.position.body'
  | 'journal.landing.position.detail'
  | 'journal.landing.position.imageAlt'
  | 'journal.landing.timeline.title'
  | 'journal.landing.timeline.eyebrow'
  | 'journal.landing.timeline.body'
  | 'journal.landing.timeline.detail'
  | 'journal.landing.timeline.imageAlt'
  | 'journal.landing.example'
  | 'journal.landing.viewImage'
  | 'journal.landing.close.eyebrow'
  | 'journal.landing.close.title'
  | 'journal.landing.close.body'
  | 'journal.landing.close.cta'

export const journalLandingMessages: LocalizedMessages<JournalLandingMessageKey> = {
  ko: {
    'journal.landing.eyebrow': 'TRADING JOURNAL · BINANCE USDⓈ-M FUTURES',
    'journal.landing.hero.title': '내 거래의 흐름을, 다시 읽을 수 있게.',
    'journal.landing.hero.body': '흩어진 체결 내역을 포지션별로 모으고, 자금 흐름과 거래 횟수부터 진입·종료 시점의 차트까지 한곳에서 복기하세요.',
    'journal.landing.hero.cta': '내 매매일지 시작하기',
    'journal.landing.hero.explore': '기능 살펴보기',
    'journal.landing.hero.scope': '현재 Binance USDⓈ-M 선물 거래를 지원합니다.',
    'journal.landing.hero.visualTitle': '내 거래가 한 장의 기록으로',
    'journal.landing.hero.previewAlt': '누적 변화, 매매 횟수, 자금 이동 표식과 포지션 손익을 함께 보여주는 매매일지 예시',
    'journal.landing.hero.previewPeriod': '최근 3개월 매매 복기',
    'journal.landing.hero.previewPosition': '다시 볼 포지션',
    'journal.landing.hero.previewNote': '기능 설명용 예시 데이터',
    'journal.landing.overview.eyebrow': '01 / THE BIG PICTURE',
    'journal.landing.overview.title': '먼저 전체를 보고, 궁금한 하루로 들어갑니다.',
    'journal.landing.overview.body': '손익 하나만 보는 대신 선물 지갑의 유입·유출과 매매가 일어난 날짜를 함께 살펴보세요.',
    'journal.landing.flow.title': '자금의 움직임을 한눈에',
    'journal.landing.flow.body': '실현 손익·수수료·펀딩과 누적 변화, 선물 지갑 유입·유출을 함께 확인합니다.',
    'journal.landing.flow.inflow': '선물 지갑 유입',
    'journal.landing.flow.outflow': '선물 지갑 유출',
    'journal.landing.flow.net': '누적 변화',
    'journal.landing.flow.chart': '기간별 누적 변화 예시 차트. 초록색 더하기 표식은 선물 지갑 유입, 빨간색 빼기 표식은 유출입니다.',
    'journal.landing.calendar.title': '매매한 날과 횟수를 한눈에',
    'journal.landing.calendar.body': '날짜별 거래 횟수를 살펴보고, 선택한 날의 매매로 바로 이어집니다.',
    'journal.landing.calendar.total': '전체 매매 수행',
    'journal.landing.calendar.unit': '회',
    'journal.landing.calendar.chart': '매매 횟수를 숫자로 표시한 날짜별 예시 달력. 수익일은 초록색, 손실일은 빨간색입니다.',
    'journal.landing.calendar.profit': '수익',
    'journal.landing.calendar.loss': '손실',
    'journal.landing.position.title': '포지션 하나에 필요한 정보가 모입니다.',
    'journal.landing.position.eyebrow': '02 / POSITION REVIEW',
    'journal.landing.position.body': '종목과 방향, 진입·종료 시각, 보유 시간, 평균 가격, 실현 손익과 수수료를 캔들 미리보기와 함께 확인하세요.',
    'journal.landing.position.detail': '흩어진 체결을 포지션 단위로 묶어 복기할 거래를 찾기 쉽게 정리합니다.',
    'journal.landing.position.imageAlt': '종목, 포지션 방향, 진입과 종료 시각, 보유 시간, 가격, 손익과 캔들 미리보기가 담긴 매매일지 화면',
    'journal.landing.timeline.title': '첫 진입부터 전체 종료까지, 차트 위에서 따라갑니다.',
    'journal.landing.timeline.eyebrow': '03 / ACTION TIMELINE',
    'journal.landing.timeline.body': '진입·추가 진입·부분 종료·전체 종료를 시간순으로 넘기며 당시 캔들과 정확한 체결 시각·가격을 함께 봅니다.',
    'journal.landing.timeline.detail': '결과 숫자만 남기지 않고 각 매매 액션이 일어난 구간을 다시 확인할 수 있습니다.',
    'journal.landing.timeline.imageAlt': '진입부터 전체 종료까지 매매 액션을 선택하고 당시 캔들과 체결 위치를 살펴보는 상세 화면',
    'journal.landing.example': '화면 예시 · 표시된 거래와 수치는 기능 설명용입니다.',
    'journal.landing.viewImage': '화면 크게 보기 ↗',
    'journal.landing.close.eyebrow': 'START YOUR REVIEW',
    'journal.landing.close.title': '지난 거래를 다음 판단의 기록으로.',
    'journal.landing.close.body': '읽기 전용 Binance API 키로 거래 내역을 연결한 뒤 매매일지를 시작하세요. 출금 권한이 없는 키를 사용해야 합니다.',
    'journal.landing.close.cta': '매매일지 열기',
  },
  en: {
    'journal.landing.eyebrow': 'TRADING JOURNAL · BINANCE USDⓈ-M FUTURES',
    'journal.landing.hero.title': 'Read the story behind your trades.',
    'journal.landing.hero.body': 'Bring scattered fills together by position. Review capital flows, trade counts, and the charts around each entry and exit in one place.',
    'journal.landing.hero.cta': 'Open my trading journal',
    'journal.landing.hero.explore': 'Explore the features',
    'journal.landing.hero.scope': 'Currently supports Binance USDⓈ-M Futures.',
    'journal.landing.hero.visualTitle': 'Your trades, in one clear record',
    'journal.landing.hero.previewAlt': 'Illustrative journal showing cumulative change, trade count, wallet transfers, and position P&L',
    'journal.landing.hero.previewPeriod': 'Recent three-month review',
    'journal.landing.hero.previewPosition': 'Position to revisit',
    'journal.landing.hero.previewNote': 'Illustrative data for this preview',
    'journal.landing.overview.eyebrow': '01 / THE BIG PICTURE',
    'journal.landing.overview.title': 'Start with the big picture. Then revisit a single day.',
    'journal.landing.overview.body': 'See Futures wallet inflows and outflows alongside the days when you traded, beyond a single P&L number.',
    'journal.landing.flow.title': 'Capital flow at a glance',
    'journal.landing.flow.body': 'Review realized P&L, fees, funding, cumulative change, and Futures wallet inflows and outflows.',
    'journal.landing.flow.inflow': 'Futures wallet inflow',
    'journal.landing.flow.outflow': 'Futures wallet outflow',
    'journal.landing.flow.net': 'Cumulative change',
    'journal.landing.flow.chart': 'Illustrative cumulative change chart. Green plus markers show Futures wallet inflows; red minus markers show outflows.',
    'journal.landing.calendar.title': 'See when and how often you traded',
    'journal.landing.calendar.body': 'Scan trade counts by day and open the trades from a selected date.',
    'journal.landing.calendar.total': 'Trades performed',
    'journal.landing.calendar.unit': 'trades',
    'journal.landing.calendar.chart': 'Illustrative calendar with numeric trade counts. Profit days are green and loss days are red.',
    'journal.landing.calendar.profit': 'Profit',
    'journal.landing.calendar.loss': 'Loss',
    'journal.landing.position.title': 'Everything you need for a position review.',
    'journal.landing.position.eyebrow': '02 / POSITION REVIEW',
    'journal.landing.position.body': 'See the symbol and side, entry and exit times, holding time, average prices, realized P&L, and fees beside a candle preview.',
    'journal.landing.position.detail': 'Fills are grouped by position so you can find the trade you want to review.',
    'journal.landing.position.imageAlt': 'Trading journal showing symbols, position sides, entry and exit times, holding times, prices, P&L, and candle previews',
    'journal.landing.timeline.title': 'Follow the chart from first entry to final exit.',
    'journal.landing.timeline.eyebrow': '03 / ACTION TIMELINE',
    'journal.landing.timeline.body': 'Step through entries, scale-ins, partial exits, and the final exit in order, with candles and exact fill times and prices.',
    'journal.landing.timeline.detail': 'Revisit the chart around each trading action, beyond the final result.',
    'journal.landing.timeline.imageAlt': 'Trade detail showing actions from first entry to final exit with candles and fill markers',
    'journal.landing.example': 'Illustrative screen · trades and figures shown are examples.',
    'journal.landing.viewImage': 'View larger ↗',
    'journal.landing.close.eyebrow': 'START YOUR REVIEW',
    'journal.landing.close.title': 'Turn past trades into a record you can revisit.',
    'journal.landing.close.body': 'Connect your trading history with a read-only Binance API key. Use a key without withdrawal permission.',
    'journal.landing.close.cta': 'Open trading journal',
  },
}
