/**
 * 체크리스트 아이템 마스터 데이터
 *
 * 백엔드는 item_key + status(TODO/LOCKED/SUCCESS)만 내려준다.
 * 제목·설명·버튼·잠금 안내 문구는 이 파일에서 정적으로 관리한다.
 */

export type ChecklistStage = 'PRE' | 'CONTRACT' | 'POST';

export interface ChecklistButton {
  label: string;
  url?: string;
  actionId?: string;
  type: 'primary' | 'secondary';
}

export interface ChecklistMasterItem {
  title: string;
  stage: ChecklistStage;
  /** 이 항목의 용도·개념 설명 */
  whatIsIt: string;
  /** 이 항목을 왜 해야 하는지 설명 */
  whyDoIt: string;
  additionalNote?: string;
  /** 그룹 헤더 여부. true이면 하위 항목을 접을 수 있는 컨테이너로 렌더링한다. */
  isGroup?: boolean;
  /** 부모 그룹의 item_key. 없으면 최상위 항목이다. */
  parentKey?: string;
  /** LOCKED 상태일 때 표시할 잠금 해제 안내 문구. null이면 선행 조건 없음. */
  lockedMessage: string | null;
  buttons?: ChecklistButton[];
  relatedDocuments?: string[];
}

export const CHECKLIST_MASTER: Record<string, ChecklistMasterItem> = {
  // ── 계약 전 (PRE) ──────────────────────────────────────────────────────────

  INSURANCE_CHECK_DAGAGU: {
    title: '보증보험 가입 가능 여부 확인하기',
    stage: 'PRE',
    whatIsIt:
      '다가구 주택의 보증보험 가입 가능 여부를 확인하기 위해서 내 보증금 외에 건물 내 다른 ' +
      '세입자들의 보증금과 대출이 얼만큼 쌓여있는지 파악하는 거에요.',
    whyDoIt:
      '다가구 주택은 한 건물 안에 여러 세대가 살고 있어서 등기부 하나로 전체 건물이 ' +
      '묶여 있어요. 때문에 선순위 세입자들의 보증금이 많으면 내 보증금이 뒤로 밀릴 수 있어요. ' +
      '내 보증금 안전 여부 판단을 위해 보증보험 가입 가능 여부를 미리 확인해야 해요.',
    lockedMessage: '등기부등본 발급이 완료되어야 확인할 수 있어요.',
    relatedDocuments: ['건축물대장', '등기부등본', '선순위임차목록', '실거래가'],
    buttons: [
      { label: 'HUG 전세보증금반환보증', url: 'https://www.khug.or.kr/hug/web/ig/dr/igdr000001.jsp', type: 'secondary' },
      { label: 'SGI 전세금보장신용보험', url: 'https://www.sgic.co.kr/biz/ccp/index.html?p=CCPPRD040301F01', type: 'secondary' },
      { label: 'HF 전세보증금반환보험', url: 'https://www.hf.go.kr/ko/sub02/sub02_05_06.do', type: 'secondary' },
      { label: '보증보험 가입 가능 여부 확인', actionId: 'insurance', type: 'primary' },
    ],
  },

  INSURANCE_CHECK_OTHERS: {
    title: '보증보험 가입 가능 여부 확인하기',
    stage: 'PRE',
    whatIsIt:
      '아파트·오피스텔·연립다세대·단독 주택의 보증 보험 가입 여부를 확인하기 위해서 내 보증금, 집주인이 ' +
      '이 집을 담보로 은행에서 빌린 돈(근저당권 채권최고액), 그리고 실거래가(시세)를 비교하는 거에요.',
    whyDoIt:
      '특히 연립다세대(빌라)나 오피스텔의 경우, 전세금이 나라에서 정한 집값(공시가격)의 126%를 초과하면 ' +
      '보증보험 가입이 아예 불가능해요. 따라서 계약 전 중개사에게 126% 충족 여부를 명확히 요구해야만 ' +
      '안전하게 내 돈을 지킬 수 있어요. 보증 보험 가입 여부를 통해 미리 파악할 수 있어요. ',
    lockedMessage: '등기부등본 발급이 완료되어야 확인할 수 있어요.',
    relatedDocuments: ['건축물대장', '등기부등본', '실거래가'],
    buttons: [
      { label: 'HUG 전세보증금반환보증', url: 'https://www.khug.or.kr/hug/web/ig/dr/igdr000001.jsp', type: 'secondary' },
      { label: 'SGI 전세금보장신용보험', url: 'https://www.sgic.co.kr/biz/ccp/index.html?p=CCPPRD040301F01', type: 'secondary' },
      { label: 'HF 전세보증금반환보험', url: 'https://www.hf.go.kr/ko/sub02/sub02_05_06.do', type: 'secondary' },
      { label: '보증보험 가입 가능 여부 확인', actionId: 'insurance', type: 'primary' },
    ],
  },

  TRUST_LANDLORD: {
    title: '등기부등본 발급 및 분석하기',
    stage: 'PRE',
    isGroup: true,
    whatIsIt:
      '등기부등본을 발급받아 이 집의 소유자가 누구인지, 이 집의 실제 권한이 겉보기 집주인인지 신탁회사인지 확인하는 단계예요. ' +
      '발급 → 분석 순서로 진행하면 됩니다.',
    whyDoIt:
      '실제 집주인이 아닌 사람과 계약하면 계약이 무효가 되고 보증금을 돌려받기 어려워요. ' +
      '가짜 집주인에게 속아 보증금을 잃거나, 신탁회사와의 계약 누락으로 계약이 통째로 무효가 되는 ' +
      '가장 전형적인 전세사기를 예방할 수 있어요.',
    lockedMessage: null,
  },

  REGISTRY_ISSUE: {
    title: '등기부등본 발급받기',
    stage: 'PRE',
    parentKey: 'TRUST_LANDLORD',
    whatIsIt:
      '인터넷(대법원 인터넷등기소)이나 주민센터에서 발급받을 수 있어요.',
    whyDoIt:
      '등기부등본은 \'부동산 신분증\' 같은 서류에요. 전세 계약 전에 등기부등본을 확인하지 않으면, ' +
      '이미 빚이 잔뜩 있는 집에 전세금을 넣는 ' +
      '위험한 상황이 생길 수 있어요. 집의 법적 상태를 아는 것이 안전한 전세의 첫걸음이에요.',
    additionalNote: '발급 비용은 한 건당 1,000원이며, 계약 직전과 잔금 지급 전 두 번 발급하는 걸 권장해요.',
    lockedMessage: null,
    buttons: [
      { label: '등기부등본 발급하러가기', url: 'https://www.iros.go.kr/index.jsp', type: 'secondary' },
      { label: '둥지에서 등기부등본 발급하기', actionId: 'registry_issue', type: 'primary' },
    ],
  },

  REGISTRY_ANALYZE: {
    title: '등기부등본 분석하기',
    stage: 'PRE',
    parentKey: 'TRUST_LANDLORD',
    whatIsIt:
      '발급받은 등기부등본에서 이 집의 소유자가 누구인지, 빚이 얼마나 있는지, 다른 사람의 권리는 없는지 등 ' +
      '집에 대한 모든 법적 정보를 꼼꼼히 살펴보는 거예요.',
    whyDoIt:
      '등기부등본에는 눈에 보이지 않는 위험이 숨어있어요. 이를 확인하지 않고 계약했다가 집이 경매로 ' +
      '넘어가면 전세금을 한 푼도 못 돌려받을 수 있어요.',
    lockedMessage: '등기부등본 발급이 완료되어야 분석할 수 있어요.',
    buttons: [
      { label: '등기부등본 분석하기', actionId: 'registry_analysis', type: 'primary' },
    ],
  },

  EMPTY_JEONSE_DAGAGU: {
    title: '깡통전세인지 확인하기',
    stage: 'PRE',
    whatIsIt:
      '다가구 주택이기 때문에 세입자들의 돈(선순위 보증금) 합계가 집값을 초과하는지 등을 통해  ' +
      '깡통전세 위험성을 확인하는 거예요. 2024년 7월부터 공인중개사에게 다가구 선순위 보증금 총액과 ' +
      '체납 사실을 설명할 법적 의무가 생겼으니, 당당하게 설명을 요구하세요.',
    whyDoIt:
      '다가구는 경매로 넘어가면 낙찰 대금 하나를 두고 선순위 세입자들부터 순차적으로 돈을 나눠  ' +
      '가지기 때문에 나보다 앞선 세입자들의 돈(선순위 보증금) 합계가 집값을 초과하면 위험해요. ' +
      '앞선 세입자의 보증금이 많으면 내 차례가 왔을 때 돌려받을 돈이 0원일 수 있어요.',
    lockedMessage: null,
    relatedDocuments: ['등기부등본', '선순위임차목록', '실거래가'],
    buttons: [
      { label: '국토교통부 전월세 실거래가 조회', url: 'https://rt.molit.go.kr/pt/gis/gis.do?srhThingSecd=A&mobileAt=', type: 'secondary' },
      { label: '선순위임차목록 확인 (주민센터)', type: 'secondary' },
      { label: '깡통전세 위험도 분석', actionId: 'risk', type: 'primary' },
    ],
  },

  EMPTY_JEONSE_YEONLIP: {
    title: '깡통전세인지 확인하기',
    stage: 'PRE',
    whatIsIt:
      '등기부상 대출(근저당권 채권최고액)과 내 전세금의 합계를 이 집의 실거래가(시세)와 비교해서 ' +
      '깡통전세 위험성을 확인하는 거예요. ',
    whyDoIt:
      '시세 하락이나 집주인 대출이 많으면 전세금을 돌려받지 못할 수 있어요. ' +
      '특히 신축 빌라는 시세 파악이 어려워 더욱 주의해야 해요.',
    lockedMessage: null,
    relatedDocuments: ['등기부등본', '실거래가'],
    buttons: [
      { label: '국토교통부 전월세 실거래가 조회', url: 'https://rt.molit.go.kr/pt/gis/gis.do?srhThingSecd=A&mobileAt=', type: 'secondary' },
      { label: '깡통전세 위험도 분석', actionId: 'risk', type: 'primary' },
    ],
  },

  EMPTY_JEONSE_APT_OFFICE: {
    title: '깡통전세인지 확인하기',
    stage: 'PRE',
    whatIsIt:
      '국토교통부 실거래가 시스템에서 아파트와 오피스텔의 최근 거래가를 확인하고, ' +
      '내 전세금 + 등기부상 대출 합계가 그 금액보다 낮은지 확인하는 거예요.',
    whyDoIt:
      '전세가율(전세금÷매매가)이 높을수록 집값이 떨어졌을 때 보증금을 못 돌려받을 위험이 ' +
      '커져요. 보통 전세가율 80% 이상이면 위험 신호로 봐요.',
    lockedMessage: null,
    relatedDocuments: ['등기부등본', '실거래가'],
    buttons: [
      { label: '국토교통부 실거래가 조회', url: 'https://rt.molit.go.kr/pt/gis/gis.do?srhThingSecd=A&mobileAt=', type: 'secondary' },
      { label: '깡통전세 위험도 분석', actionId: 'risk', type: 'primary' },
    ],
  },

  ILLEGAL_BUILDING: {
    title: '건축물대장 발급 및 위반 건축물 여부 확인하기',
    stage: 'PRE',
    isGroup: true,
    whatIsIt:
      '이 집이 법적으로 주택으로 허가된 건물인지, 허가 없이 지은 불법 건축물은 아닌지 ' +
      '확인하는 단계예요. 건축물대장을 발급받아 건물 용도, 동·호수, 위반 여부 등을 살펴보는 거예요.',
    whyDoIt:
      '불법·위반 건축물은 전입신고가 안 되는 경우가 있어요. 전입신고를 못 하면 ' +
      '주택임대차보호법의 보호를 받지 못해 보증금 보호가 안 될 수 있어요.',
    lockedMessage: null,
  },

  BUILDING_ISSUE: {
    title: '건축물대장 발급하기',
    stage: 'PRE',
    parentKey: 'ILLEGAL_BUILDING',
    whatIsIt:
      '건축물대장을 발급받는 거예요. 정부24 홈페이지나 주민센터에서 무료로 발급받을 수 있어요.',
    whyDoIt:
      '건축물대장은 \'건물 신분증\'같은 서류예요. 등기부등본에는 나오지 않는 건물의 법적 정보가 ' +
      '건축물대장에 담겨 있어요. 불법 건물인지, 주거용으로 허가된 건물인지 파악하려면 반드시 필요해요.',
    lockedMessage: null,
    buttons: [
      { label: '정부24 건축물대장 발급', url: 'https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=15000000098&HighCtgCD=A02004002&tp_seq=01&Mcode=10205', type: 'secondary' },
      { label: '건축물대장 발급하기', actionId: 'building', type: 'primary' },
    ],
  },

  BUILDING_ANALYZE: {
    title: '건축물대장 분석하기',
    stage: 'PRE',
    parentKey: 'ILLEGAL_BUILDING',
    whatIsIt:
      '발급받은 건축물대장에서 이 집이 주거용으로 허가된 건물인지, 내가 계약하려는 ' +
      '방 번호가 대장상 호수와 일치하는지, 위반 건축물 표시가 없는지 확인하는 거예요.',
    whyDoIt:
      '상가(근린생활시설)를 주거용으로 꾸민 집에 전세를 들면 주택임대차보호법 보호를 받지 ' +
      '못할 수 있어요. 또 대장상 호수가 다르면 전입신고 자체가 거부될 수 있어요.',
    lockedMessage: '건축물대장 발급이 완료되어야 분석할 수 있어요.',
    buttons: [
      { label: '건축물대장 분석하러가기', actionId: 'building', type: 'primary' },
    ],
  },

  // ── 계약 중 (CONTRACT) ─────────────────────────────────────────────────────

  REGISTRY_RECHECK: {
    title: '등기부등본 재발급 및 변경사항 확인하기',
    stage: 'CONTRACT',
    isGroup: true,
    whatIsIt:
      '계약서에 도장을 찍기 직전, 등기부등본을 새로 발급해서 변화가 없는지 다시 확인하는 새로 발급해서 변화가 없는지 다시 확인하는 ' +
      '단계예요. \'계약 전에 이미 봤는데 왜 또 봐요?\'라고 생각할 수 있지만, 그 사이에 상황이 바뀔 수 있어요.',
    whyDoIt:
      '같은 집에 여러 명과 이중계약을 맺거나, 갑자기 대출이 새로 설정되거나, ' +
      '집이 다른 사람에게 팔리는 일이 실제로 발생해요. 계약서에 서명하기 직전 반드시 한 번 더 확인하세요.',
    lockedMessage: null,
  },

  REGISTRY_REISSUE: {
    title: '등기부등본 다시 발급하기',
    stage: 'CONTRACT',
    parentKey: 'REGISTRY_RECHECK',
    whatIsIt:
      '인터넷(대법원 인터넷등기소)이나 주민센터에서 발급받을 수 있어요.',
    whyDoIt:
      '계약 직전에 변경된 사항이 있는지 확인해요.',
    additionalNote: '발급 비용은 한 건당 1,000원이며, 재발급 후 바로 아래 \'등기부등본 변경사항 확인하기\' 항목도 진행해 주세요.',
    lockedMessage: null,
    buttons: [
      { label: '등기부등본 발급하러가기', url: 'https://www.iros.go.kr/index.jsp', type: 'secondary' },
      { label: '둥지에서 등기부등본 발급하기', actionId: 'registry_issue', type: 'primary' },
    ],
  },

  REGISTRY_REANALYZE: {
    title: '등기부등본 변경사항 확인하기',
    stage: 'CONTRACT',
    parentKey: 'REGISTRY_RECHECK',
    whatIsIt:
      '재발급한 등기부등본에서 계약 전 조회 때와 달라진 점이 없는지 분석하는 단계예요.',
    whyDoIt:
      '계약서에 서명하기 직전 반드시 한 번 더 확인하세요. 이 단계를 놓치면 대출 신규 설정이나 ' +
      '소유권 변동을 모른 채 계약하게 될 수 있어요.',
    lockedMessage: '등기부등본 재발급이 완료되어야 재확인할 수 있어요.',
    buttons: [
      { label: '등기부등본 분석하기', actionId: 'registry', type: 'primary' },
    ],
  },


  BROKERAGE_FEE: {
    title: '중개 수수료 확인하기',
    stage: 'CONTRACT',
    whatIsIt:
      '공인중개사에게 내야 하는 중개 수수료는 법으로 한도가 정해져 있기 때문에 확인하는 거예요. ' +
      '보증금과 지역에 따라 한도가 달라지며, 그 한도 내에서 협상이 가능해요. 부가가치세(VAT)는 ' +
      '별도 청구될 수 있어요.',
    whyDoIt:
      '한도를 모르면 과도한 수수료를 낼 수 있어요. 거래 전 반드시 법정 한도를 확인하고, ' +
      '만약 중개사의 고의/과실로 계약이 파기된다면 수수료를 내지 않아도 됩니다.',
    lockedMessage: null,
    buttons: [
      { label: '한국공인중개사협회 중개보수 요율표', url: 'https://www.kar.or.kr/pinfo/brokerfee.asp', type: 'secondary' },
    ],
  },

  BROKER_VERIFY: {
    title: '공인중개사 자격 확인하기',
    stage: 'CONTRACT',
    whatIsIt:
      '집을 소개해 준 중개사가 국가에 등록된 정식 공인중개사인지, 영업 중인 정상 사무소인지 ' +
      '확인하는 단계예요. 국가공간정보포털에서 중개사 이름과 등록번호를 조회할 수 있어요.',
    whyDoIt:
      '무등록 중개업자는 사고가 나도 책임을 지지 않고 보증보험도 없어서 어떤 보호도 받을 수 ' +
      '없어요. 중개사 확인은 거래 안전장치를 확보하는 가장 기본적인 방법이에요.',
    lockedMessage: null,
    buttons: [
      { label: '공인중개사 자격 확인', url: 'https://www.vworld.kr/dtld/broker/dtld_list_s001.do', type: 'secondary' },
    ],
  },

  LANDLORD_VERIFY: {
    title: '대리인과 계약 시 확인하기',
    stage: 'CONTRACT',
    isGroup: true,
    whatIsIt:
      '지금 나와 계약하는 사람이 등기부등본에 적힌 실제 집주인이 맞는지, 신분증을 보고 ' +
      '직접 대조하는 과정이에요.',
    whyDoIt:
      '가짜 집주인에게 속아 전세금을 통째로 잃는 게 가장 전형적인 전세사기 수법이에요. ' +
      '등기부등본 소유자 이름과 신분증을 반드시 대조하세요.',
    lockedMessage: null,
  },

  PROXY_AUTHORIZATION: {
    title: '대리인과 계약 시 위임장 확인하기',
    stage: 'CONTRACT',
    parentKey: 'LANDLORD_VERIFY',
    whatIsIt:
      '집주인이 직접 나오지 않고 대리인이 대신 나왔을 때, 집주인이 작성한 위임장을 확인하는 단계예요. ' +
      '위임장에는 인감도장이 명확히 찍혀 있어야 하며, 서명이나 지장으로 대체되거나 내용이 비어 있는 ' +
      '백지 위임장은 절대 수용해서는 안 됩니다.',
    whyDoIt:
      '내가 철저히 서류 원본을 검증했다면, 대리인이 사기를 쳤더라도 법이 나를 보호해 주는 방어막(표현대리)이 ' +
      '생깁니다. 하지만 가족이라도 공식 위임장 확인을 소홀히 하면 보증금을 전부 잃을 수 있어요.',
    lockedMessage: null,
  },

  PROXY_SEAL_VERIFY: {
    title: '대리인과 계약 시 인감증명서 진위 및 송금 원칙 확인하기',
    stage: 'CONTRACT',
    parentKey: 'LANDLORD_VERIFY',
    whatIsIt:
      '위임장에 찍힌 도장과 \'최근 3개월 이내 발급된 인감증명서 원본\'의 도장이 완벽히 일치하는지 ' +
      '육안으로 대조하고, 정부24 시스템으로 증명서 진위를 검증하는 단계예요.',
    whyDoIt:
      '인감증명서 원본 확인 없이 사본만 믿거나, 대리인 개인 계좌로 돈을 보내면 사기의 표적이 됩니다. ' +
      '대리인이 누구든 계약금과 잔금은 반드시 등기부등본상 소유주 본인의 명의로 된 계좌로만 송금하세요.',
    lockedMessage: null,
    buttons: [
      { label: '인감증명 발급 사실 확인', url: 'https://www.gov.kr/mw/EgovPageLink.do?link=ingam/ingam', type: 'secondary' },
    ],
  },

  UNPAID_TAX: {
    title: '집주인의 미납 세금·임금채권 확인하기',
    stage: 'CONTRACT',
    whatIsIt:
      '집주인이 나라에 밀린 세금(조세채권)이나 본인 회사 직원에게 밀린 월급(임금채권)이 있는지 ' +
      '확인하는 단계예요. 임대인의 동의를 얻어 관할 세무서에서 미납 국세 등을 열람할 수 있어요.',
    whyDoIt:
      '국가 세금과 직원의 최종 3개월치 임금 등은 경매 시 내 확정일자보다 무조건 먼저 배당되는 ' +
      '\'0순위 채권\'이에요. 등기부가 깨끗해도 세금이 체납되어 있으면 내 보증금이 밀릴 수 있으니 열람을 꼭 요구하세요.',
    additionalNote:
      '임대인과 함께 관할 세무서를 방문하거나 임대인에게 동의서를 받아 단독 방문하여 확인할 수 있어요. ' +
      '공인중개사에게 시스템을 통한 체납 정보 확인을 당당하게 요구하세요.',
    lockedMessage: null,
  },

  RESIDENT_CHECK: {
    title: '선순위 세입자 확인하기 (주민센터 방문)',
    stage: 'CONTRACT',
    whatIsIt:
      '단독·다가구 주택의 경우, 나보다 먼저 이 집에 전입신고를 한 세입자가 있는지 주민센터에 방문하여 ' +
      '오프라인으로 발급되는 \'전입세대확인서\'와 \'임대차 정보 제공 요청서\'를 확인하는 절차예요.',
    whyDoIt:
      '먼저 들어온 세입자는 경매 시 나보다 먼저 보증금을 챙겨서 나갈 권리(선순위 보증금)가 있어요. ' +
      '계약 전 공인중개사가 설명한 내용과 주민센터 발급 서류에 오차가 있다면 즉시 계약을 무효로 해야 합니다.',
    lockedMessage: null,
  },

  CONTRACT_CHECK: {
    title: '계약서 독소조항 확인하기',
    stage: 'CONTRACT',
    isGroup: true,
    whatIsIt:
      '',
    whyDoIt:
      '',
    lockedMessage: '계약서 업로드가 완료되어야 검토할 수 있어요.',
  },

  CONTRACT_UPLOAD: {
    title: '계약서 업로드하기',
    stage: 'CONTRACT',
    parentKey: 'CONTRACT_CHECK',
    whatIsIt:
      '계약서에 서명하기 전에 초안을 미리 요청해서, 불리한 조항이나 이상한 내용이 있는지 ' +
      '검토할 시간을 갖는 거예요.',
    whyDoIt:
      '계약서에 서명하면 그 내용에 법적으로 구속돼요. 서명 전에 꼼꼼히 검토하지 않으면 ' +
      '나중에 불리한 조항 때문에 피해를 볼 수 있어요.',
    lockedMessage: null,
    buttons: [
      { label: '계약서 업로드하기', actionId: 'contract_upload', type: 'primary' },
    ],
  },

  CONTRACT_ANALYZE: {
    title: '계약서 분석하기',
    stage: 'CONTRACT',
    parentKey: 'CONTRACT_CHECK',
    whatIsIt:
      '임차인에게 일방적으로 불리한 독소조항을 찾아내고, 나를 보호해 줄 필수 특약을 추가하는 단계예요. ' +
      '특히 \'잔금 지급일 다음 날까지는 집을 담보로 새로운 대출을 받지 않으며, 위반 시 계약을 즉시 해지하고 위약금을 지급한다\'는 문구를 반드시 넣어야 해요.',
    whyDoIt:
      '전입신고로 생기는 방어막(대항력)은 신고 다음날 0시(자정)부터 생기지만, 집주인의 담보대출은 당일 바로 효력이 생겨요. ' +
      '이 하루의 시간차를 노린 악의적 대출 사기를 막으려면 특약 설정이 생존의 마지노선입니다.',
    lockedMessage: '계약서 업로드가 완료되어야 검토할 수 있어요.',
    buttons: [
      { label: '계약서 분석하기', actionId: 'contract_analyze', type: 'primary' },
    ],
  },

  MANAGEMENT_FEE_CHECK: {
    title: '관리비 세부 내역 산정 근거 요구하기',
    stage: 'CONTRACT',
    whatIsIt:
      '매월 내야 하는 관리비가 어떻게 산정되었는지 임대인에게 세부 부과 내역을 당당하게 요구하는 단계예요. ' +
      '2025년 법 개정으로 임차인은 이를 정당하게 요청할 수 있으며 임대인은 무조건 이에 따라야 해요.',
    whyDoIt:
      '임대료 인상 상한선(5% 룰)을 피하기 위해 임대인이 관리비를 수십만 원씩 부풀리는 꼼수를 막기 위해서예요. ' +
      '실제 비용보다 부풀려진 부당한 관리비는 반환 청구 소송의 대상이 될 수 있는 강력한 무기가 됩니다.',
    lockedMessage: null,
  },

  // ── 계약 후 (POST) ─────────────────────────────────────────────────────────

  BALANCE_CHECK: {
    title: '등기부등본 재발급 및 변경사항 확인하기',
    stage: 'POST',
    isGroup: true,
    whatIsIt:
      '',
    whyDoIt:
      '',
    lockedMessage: null,
  },

  REGISTRY_FINAL_ISSUE: {
    title: '등기부등본 다시 발급하기',
    stage: 'CONTRACT',
    parentKey: 'BALANCE_CHECK',
    whatIsIt:
      '인터넷(대법원 인터넷등기소)이나 주민센터에서 발급받을 수 있어요.',
    whyDoIt:
      '잔금을 내는 순간 법적 보호가 시작되므로 그 직전에 반드시 확인해야 해요.',
    additionalNote: '발급 비용은 한 건당 1,000원이며, 재발급 후 바로 아래 \'등기부등본 변경사항 확인하기\' 항목도 진행해 주세요.',
    lockedMessage: null,
    buttons: [
      { label: '등기부등본 발급하러가기', url: 'https://www.iros.go.kr/index.jsp', type: 'secondary' },
      { label: '둥지에서 등기부등본 발급하기', actionId: 'registry_issue', type: 'primary' },
    ],
  },

  REGISTRY_FINAL_ANALYZE: {
    title: '등기부등본 변경사항 확인하기',
    stage: 'CONTRACT',
    parentKey: 'BALANCE_CHECK',
    whatIsIt:
      '전세 잔금을 내기 직전, 등기부등본을 새로 발급해서 변화가 없는지 확인하고, 이전 세입자가 ' +
      '제대로 퇴거했는지, 계약서 특약이 지켜졌는지 점검하는 단계예요.',
    whyDoIt:
      '계약서 쓴 날부터 잔금 치르는 날 사이에 집주인이 대출을 새로 받거나, 다른 사람에게 집을 ' +
      '팔거나, 이중계약을 맺지는 않았는지 확인해야 해요.',
    lockedMessage: '등기부등본 재발급이 완료되어야 재확인할 수 있어요.',
    buttons: [
      { label: '등기부등본 분석하기', actionId: 'registry', type: 'primary' },
    ],
  },

  PHOTO: {
    title: '입주 후 집 상태 사진 찍기',
    stage: 'POST',
    whatIsIt:
      '입주 전 집 곳곳의 현재 상태(벽, 바닥, 창문 등)를 사진으로 꼼꼼히 찍어두는 거예요. ',
    whyDoIt:
      '퇴거할 때 원래부터 있던 하자인지, 내가 새로 만든 하자인지를 증명하는 증거가 되기 때문에 ' +
      '집주인이 과도한 원상복구 비용을 요구할 때 매우 큰 도움이 돼요.',
    lockedMessage: null,
  },

  LEASE_REPORT: {
    title: '임대차신고제 신고하기',
    stage: 'POST',
    whatIsIt:
      '임대인·임차인이 함께(또는 공인중개사를 통해) 계약 내용을 부동산거래관리시스템에 신고하는 단계예요. ' +
      '계약일로부터 30일 이내에 완료해야 하며, 신고 즉시 확정일자가 자동으로 부여돼요.',
    whyDoIt:
      '2025년 6월부터 과태료 유예기간이 완전히 종료됐어요. 기한을 넘기면 최대 30만 원, ' +
      '허위 신고 시 100만 원의 과태료가 부과되니 이사 직후 바로 신고하세요. ' + 
      "확정일자가 생기면 집이 경매로 넘어가도 내 보증금을 돌려받을 우선순위(우선변제권)가 확보돼요.",
    lockedMessage: null,
    buttons: [
      { label: '임대차신고제 신고하기', url: 'https://rtms.molit.go.kr/', type: 'primary' },
    ],
  },

  MOVE_IN: {
    title: '전입신고하여 대항력 확보하기',
    stage: 'POST',
    whatIsIt:
      '①이 집에 실제로 이사해서 살고, ②주민센터에 \'저 이사 왔어요\'라고 신고(전입신고)하는 거예요. ' +
      '이 두 가지를 모두 마친 다음 날 0시(자정)부터 나를 지켜주는 \'대항력\'이 생겨요.',
    whyDoIt:
      '대항력이 있으면 계약 기간 중에 집주인이 바뀌어도 새 집주인에게 \'저 계약 기간 끝날 때까지 ' +
      '여기 살 거예요\'라고 당당히 말할 수 있어요. 0시부터 효력이 발생하니 이사 당일 즉시 신고하세요.',
    lockedMessage: null,
    buttons: [
      { label: '정부24 전입신고+', url: 'https://www.gov.kr/portal/onestopSvc/transferReport', type: 'secondary' },
    ],
  },

  FIXED_DATE: {
    title: '확정일자 받기',
    stage: 'POST',
    whatIsIt:
      '계약서에 주민센터나 법원의 도장(확정일자)을 받는 거예요. 이 도장이 찍힌 날짜를 기준으로 ' +
      '집이 경매에 넘어가도 다른 사람보다 내 보증금을 우선해서 안전하게 돌려받을 강력한 권리(우선변제권)가 생겨요.',
    whyDoIt:
      '전입신고만 하면 쫓겨나지 않을 힘(대항력)은 생기지만, 돈을 돌려받을 순위는 정해지지 않아요. ' +
      '확정일자까지 당일에 같이 받아야 완전한 보호막이 완성돼요. ' +
      '임대차신고제 대상이 아닌 소액 계약(보증금 6,000만 원 이하·월세 30만 원 이하)은 신고 시 확정일자가 자동 부여되지 않으니 반드시 따로 챙기세요.',
    additionalNote: '주민센터에서 전입신고와 함께 확정일자 신청을 한 번에 처리하는 게 가장 안전해요.',
    lockedMessage: null,
    buttons: [
      { label: '온라인등기소 전자확정일자 신청', url: 'https://www.iros.go.kr/index.jsp#', type: 'secondary' },
    ],
  },

  DEPOSIT_INSURANCE: {
    title: '전세보증금 반환보증 가입하기',
    stage: 'POST',
    whatIsIt:
      '전세계약이 끝났을 때 집주인이 보증금을 돌려주지 않으면, HUG(주택도시보증공사)나 ' +
      'SGI서울보증이 집주인 대신 내 돈을 먼저 돌려주는 보험이에요.',
    whyDoIt:
      '전세사기는 대부분 계약이 끝난 후 돈을 돌려받지 못하는 상황에서 폭발해요. ' +
      '최악의 상황을 대비한 마지막이자 가장 확실한 안전망이므로 가입 조건이 된다면 무조건 가입하세요.',
    lockedMessage: null,
    buttons: [
      { label: 'HUG 전세보증금반환보증', url: 'https://www.khug.or.kr/hug/web/ig/dr/igdr000001.jsp', type: 'secondary' },
      { label: 'SGI 전세금보장신용보험', url: 'https://www.sgic.co.kr/biz/ccp/index.html?p=CCPPRD040301F01', type: 'secondary' },
      { label: 'HF 전세보증금반환보험', url: 'https://www.hf.go.kr/ko/sub02/sub02_05_06.do', type: 'secondary' },
    ],
  },
};
