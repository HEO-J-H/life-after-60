/**
 * regulatory-reference.js — 세법·연금·공제 요약 (도구 안내용, 법률 자문 아님)
 * 수정 시: REVIEW_STAMP 갱신 + law.go.kr·국세청·금융위·금융투자협회·과학기술인공제회·고용노동부 병행 확인
 */
(function (global) {
  'use strict';

  var REVIEW_STAMP = '2026-12-29';

  var AS_OF_NOTE =
    '<span class="legal-asof-note">(안내 기준: <b>' +
    REVIEW_STAMP +
    '</b> 시점 법령·고시 <b>일반 요지</b> — 개정·해석·개별 사정에 따라 달라질 수 있음)</span>';

  /** 직업군 마스터: 칩·셀렉트·AI 요약·시나리오 힌트·버튼 라벨을 한곳에서 */
  var JOB_TYPE_OPTIONS = [
    {
      id: 'employee',
      chipLabel: '직장인',
      selectLabel: '직장인 (급여소득)',
      aiSummaryLabel: '직장인(급여소득)',
      scenarioHintLabel: '직장인',
    },
    {
      id: 'researcher',
      chipLabel: '연구·R&D',
      selectLabel: '연구원·R&D (과학기술인공제 등)',
      aiSummaryLabel: '연구원·R&D(과학기술인공제·퇴직연금 등 병행 가능)',
      scenarioHintLabel: '연구원·R&D',
    },
    {
      id: 'civil',
      chipLabel: '공무원·교직·군경',
      selectLabel: '공무원·교직·군인 등 공적연금 대상',
      aiSummaryLabel: '공무원·교직·군인 등 공적연금 병행',
      scenarioHintLabel: '공무원·교직·군인',
    },
    {
      id: 'self',
      chipLabel: '자영·프리랜서',
      selectLabel: '자영업·프리랜서',
      aiSummaryLabel: '자영업·프리랜서(종합소득·노란우산공제 등)',
      scenarioHintLabel: '자영업·프리랜서',
    },
    {
      id: 'retired',
      chipLabel: '은퇴·무직',
      selectLabel: '은퇴·무직 (연금·임대·투자소득 중심)',
      aiSummaryLabel: '은퇴·기타소득 중심',
      scenarioHintLabel: '은퇴·무직',
    },
  ];

  function jobTypeAiSummaryLabel(jobType) {
    var i;
    for (i = 0; i < JOB_TYPE_OPTIONS.length; i++) {
      if (JOB_TYPE_OPTIONS[i].id === jobType) {
        return (
          JOB_TYPE_OPTIONS[i].aiSummaryLabel ||
          JOB_TYPE_OPTIONS[i].selectLabel ||
          jobType ||
          '미지정'
        );
      }
    }
    return jobType || '미지정';
  }

  function jobTypeScenarioHintLabel(jobType) {
    var i;
    for (i = 0; i < JOB_TYPE_OPTIONS.length; i++) {
      if (JOB_TYPE_OPTIONS[i].id === jobType) {
        return JOB_TYPE_OPTIONS[i].scenarioHintLabel || JOB_TYPE_OPTIONS[i].chipLabel || jobType || '';
      }
    }
    return jobType || '';
  }

  /**
   * 금융투자협회 집합투자증권(펀드) 투자위험등급 표준(제1~제6위험등급).
   * 제1등급 = 위험 최고, 제6등급 = 위험 최저(단, 상품·설명서 정의가 우선).
   */
  var FUND_RISK_GRADE_LABELS = {
    1: '매우 높은 위험',
    2: '높은 위험',
    3: '다소 높은 위험',
    4: '보통 위험',
    5: '낮은 위험',
    6: '매우 낮은 위험',
  };

  /**
   * 시뮬 입력용: 협회 위험등급 → 비보장형·장기 가정 참고 연수익률 중앙값(%).
   * 실제 펀드 수익·원금 보장 여부는 투자설명서·약관을 따릅니다.
   */
  var FUND_RISK_GRADE_REF_RR = { 1: 9.5, 2: 8, 3: 6.5, 4: 5, 5: 3.8, 6: 3.2 };

  /** @deprecated 구버전 시뮬(등급 1~5, 숫자 작을수록 보수적 가정). getDefaultOptRefRRForGrade에서 신규 1~6 우선. */
  var DEFAULT_OPTION_GRADE_REF_RR = { 1: 3.2, 2: 4.5, 3: 6, 4: 8, 5: 9.5 };

  function buildAIRegulatoryBlock(jobType) {
    var jtLabel = jobTypeAiSummaryLabel(jobType);
    return (
      '[법령·제도 요약 — ' +
      REVIEW_STAMP +
      ' 검토, 일반 안내]\n' +
      '직업군(기본정보): ' +
      jtLabel +
      '\n' +
      '· 연금저축·적립IRP: 납입액 세액공제(소득세법 §59의3) — 연금저축 연 600만·IRP 합산 900만 한도, 총급여 5,500만 이하 16.5%·초과 13.2%, 연금계좌 총 납입 연 1,800만, ISA 만기자금 이전 시 10%(최대 300만, 2027년부터 직전 2년 공제분 차감) 추가. 2027년 납입분부터 청년은 퇴직연금계좌(IRP 등) 납입액에 소득과 관계없이 16.5%(연금저축 제외, 청년 나이 기준은 시행령 확정 전)\n' +
      '· 연금 수령: 연금소득세 5.5%(70세 미만)·4.4%(70~79)·3.3%(80+), 사적연금 연 1,500만 초과 시 종합과세 또는 16.5% 분리과세 선택, 퇴직소득 연금수령 시 퇴직소득세 30%(수령 10년 초과분 40%, 20년 초과분 50%) 감면\n' +
      '· 국민연금: 2025 개혁 — 보험료율 2026년 9.5%→2027년 10%→매년 0.5%p↑ 2033년 13%, 소득대체율 43%(2026 가입분~), 1969년생 이후 65세 수령, 조기 연 −6%·연기 연 +7.2%\n' +
      '· 건강보험: 2027 보험료율 7.19%(2026과 동일), 장기요양은 건강보험료의 13.90%(2026년 13.14%), 피부양자 연소득 2,000만 이하·재산 요건. 금융소득 종합과세 기준 연 2,000만\n' +
      '· 기초연금(2026): 단독 기준연금액 월 약 34.97만, 선정기준액 단독 247만·부부 395.2만(월 소득인정액). 2027년 금액은 발표 전. 2027.4.21 이후 신청분부터 19세 이후 국내 거주 5년 이상 요건\n' +
      '· 과학기술인공제회 퇴직연금: 회원(개인)부담금 등 연금적 납입의 세제는 소득세법 등 및 공제회 안내\n' +
      '· 퇴직IRP·DC: 퇴직급여 이연·운용지시·디폴트옵션 등은 근로자퇴직급여 보장법령·금융위 고시·약관. ' +
      '펀드 위험등급은 금융투자협회 표준(제1~제6위험등급)을 따르나 상품별 표기는 설명서 확인\n' +
      '· ISA: 조특법 §91의18 — 비과세 200만(서민·농어민 400만), 초과분 9.9% 분리과세, 납입 연 2,000만·총 1억, 의무 3년. 금융투자소득세는 폐지(2024.12)\n' +
      '· 생산적금융 ISA(2027년 신설, 조특법 §91의29): 이자·배당 전액 비과세, 총 2억·연 2,000만(미사용 한도 이월), 의무 3년, 국내 주식·국내 주식형 펀드 등만 가능. 직전 3년 중 금융소득 종합과세 대상이면 가입 제외. 실제 판매 시작일은 금융사 확인, 이 시뮬 계산에는 미반영\n' +
      '· 노란우산공제: 조특법 §86의3 소득공제 — 사업소득금액 4천만 이하 600만, 4천만~1억 400만(구간 세분 시 500만), 1억 초과 200만. 중소기업중앙회 운영·중소벤처기업부 감독\n' +
      '답변 시 계좌 유형과 연결하고, 확정 세액·법률 자문이 아님을 명시. 홈택스·국세청·가입 기관 최종 확인.'
    );
  }

  function htmlDefaultOptionBlock() {
    var rows = '';
    for (var g = 1; g <= 6; g++) {
      var rr = FUND_RISK_GRADE_REF_RR[g];
      rows +=
        '<tr><td><b>제' +
        g +
        '위험등급</b></td><td>' +
        (FUND_RISK_GRADE_LABELS[g] || '—') +
        '</td><td>약 ' +
        rr +
        '%/년 <span style="color:var(--t3)">(시뮬 참고 중앙값)</span></td></tr>';
    }
    return (
      '<p style="margin:0 0 8px 0;line-height:1.65;">' +
      '<b>집합투자증권(펀드) 투자위험등급</b>은 <b>금융투자협회</b>가 정한 표준에 따라, ' +
      '국내에서 판매되는 <b>금융투자상품(펀드 등)</b>에 공통적으로 부여되는 <b>제1~제6위험등급</b> 체계입니다. ' +
      '숫자가 작을수록 일반적으로 <b>주식 등 변동성 큰 자산 비중이 큰 편</b>에 해당할 수 있으나, ' +
      '<b>투자설명서·약관·집합투자규약</b>의 정의·산출이 우선합니다. ' +
      '퇴직연금·IRP의 「디폴트옵션」 상품도 이 위험등급 체계로 안내되는 경우가 많습니다. ' +
      AS_OF_NOTE +
      '</p>' +
      '<ul style="margin:0 0 0 1.1em;padding:0;line-height:1.65;">' +
      '<li><b>본 시뮬</b>은 개별 펀드명을 구분하지 않습니다. 아래 표의 연수익률은 <b>비보장·장기 가정용 참고치</b>일 뿐이며 원금 보장이 아닙니다.</li>' +
      '<li><b>자산배분·한도</b>: 퇴직연금·IRP의 안전·위험자산 비율 등은 관련 법령·금융위 고시·약관을 따릅니다.</li>' +
      '</ul>' +
      '<div class="sim-wrap" style="overflow-x:auto;margin-top:10px;">' +
      '<table class="st" style="font-size:11px;min-width:320px;">' +
      '<thead><tr><th>등급</th><th>위험도(협회 표준안)</th><th>참고 연수익률(비보장·시뮬)</th></tr></thead>' +
      '<tbody>' +
      rows +
      '</tbody></table></div>' +
      '<p class="legal-asof-note" style="margin:8px 0 0 0;">과거 실적·시장 가정에 따른 <b>비공식 범위</b>입니다. ' +
      '실제 약정수익률·원금 보장 여부는 상품별 약관을 따릅니다.</p>'
    );
  }

  function buildJobAcctGuideHtml(jobType) {
    var blocks = {
      employee:
        '<b>직장인(급여소득)</b> ' +
        AS_OF_NOTE +
        '<ul style="margin:6px 0 0 1.1em;padding:0;line-height:1.65;">' +
        '<li><b>두기 좋은 계좌</b>: ISA, 연금저축, 적립IRP, 퇴직 시 <b>퇴직IRP</b>, 직장 <b>DC/DB 퇴직연금</b>(펀드 위험등급·운용은 약관).</li>' +
        '<li><b>혜택 요지</b>: 연금저축·적립IRP 납입액 <b>세액공제</b> 16.5%/13.2%(연금저축 600만·IRP 합산 900만 한도). ISA는 조건 충족 시 비과세·분리과세.</li>' +
        '<li><b>주의</b>: 연말정산에서 총급여·합산 공제 확정. 퇴직금 이전·IRP는 사업장·금융기관 절차.</li>' +
        '</ul>',
      researcher:
        '<b>연구원·R&D</b> ' +
        AS_OF_NOTE +
        '<ul style="margin:6px 0 0 1.1em;padding:0;line-height:1.65;">' +
        '<li><b>과학기술인공제회 퇴직연금</b>: 연구개발 인력 등을 위한 공제회 제도로, ' +
        '<b>회원(개인)부담금</b> 등에 대해 소득세법·조세특례제한법상 <b>연금계좌 세액공제</b>가 인정되는 경우가 있습니다 ' +
        '(공제 한도·총급여 요건 등은 <b>과학기술인공제회·국세청</b> 안내). ' +
        '수령 시 <b>이연퇴직소득세 감면</b>(수령 기간 등)은 조특법 개정에 따라 달라질 수 있습니다.</li>' +
        '<li><b>그 외</b>: ISA·연금저축·적립IRP·퇴직IRP — 일반 직장인과 병행 검토. 직장 DC는 펀드 위험등급·운용은 약관 확인.</li>' +
        '<li><b>주의</b>: 소득 형태에 따라 공제 제한 가능.</li>' +
        '</ul>',
      civil:
        '<b>공무원·교직·군인 등(공적연금 병행)</b> ' +
        AS_OF_NOTE +
        '<ul style="margin:6px 0 0 1.1em;padding:0;line-height:1.65;">' +
        '<li><b>두기 좋은 계좌</b>: ISA, 연금저축, 적립IRP, 퇴직IRP(해당 시).</li>' +
        '<li><b>혜택·주의</b>: 공적연금과 별도 개인 연금·ISA는 동일 법체계에서 검토하나, 소득 유형에 따라 공제 제한 가능.</li>' +
        '</ul>',
      self:
        '<b>자영업·프리랜서</b> ' +
        AS_OF_NOTE +
        '<ul style="margin:6px 0 0 1.1em;padding:0;line-height:1.65;">' +
        '<li><b>노란우산공제</b>: <b>중소기업중앙회</b> 운영(중소벤처기업부 감독) — 납입액 <b>소득공제</b>(조특법 §86의3). ' +
        '<b>종합소득금액 구간별 공제 한도</b>가 차등(과세연도마다 법령 확인). ' +
        '가입 대상·납입 한도·지급 사유는 <b>노란우산공제</b>(www.8899.or.kr) 규정.</li>' +
        '<li><b>그 외</b>: ISA, 연금저축, 적립IRP — 종합소득 확정 후 세액공제 검토.</li>' +
        '<li><b>희망저축계좌 I·II</b> 등 복지저축은 가입 요건·정부적립이 제도마다 다름 — 계좌 유형으로 추가 후 약관·은행 안내 확인.</li>' +
        '<li><b>주의</b>: 필요경비·기장·부인과세에 따라 과세표준이 달라짐.</li>' +
        '</ul>',
      retired:
        '<b>은퇴·기타소득 중심</b> ' +
        AS_OF_NOTE +
        '<ul style="margin:6px 0 0 1.1em;padding:0;line-height:1.65;">' +
        '<li><b>두기 좋은 계좌</b>: ISA, 일반 투자·예금, 기존 연금·IRP 수령 설계.</li>' +
        '<li><b>주의</b>: 과세소득이 적으면 신규 연금저축 세액공제 효과는 제한될 수 있음. 사적연금 연 1,500만·금융소득 2,000만·건보 피부양자(연소득 2,000만) 기준을 함께 점검.</li>' +
        '</ul>',
    };
    return blocks[jobType] || blocks.employee;
  }

  /** 상단 탭(순서·라벨만). 실제 패널 id = tab-{id} */
  var APP_NAV_TABS = [
    { id: 'basic', label: '📋 기본정보' },
    { id: 'accts', label: '💳 계좌설정' },
    { id: 'loans', label: '🏠 대출·보험' },
    { id: 'sim', label: '📈 시뮬레이션' },
    { id: 'scenario', label: '🎲 시나리오' },
    { id: 'holdings', label: '📦 투자수익 분석' },
    { id: 'ai', label: '🤖 AI 평가·상담' },
  ];

  /** 시나리오 탭: 직업군별 수익률·인출 시작 나이 프리셋 */
  var JOB_SCENARIO_PRESETS = {
    employee: {
      opt: '10',
      avg: '7',
      pes: '3',
      div: '6',
      setScwStart: null,
      msg: '직장인 균형형으로 맞췄습니다.',
    },
    researcher: {
      opt: '10',
      avg: '7',
      pes: '3',
      div: '6',
      setScwStart: null,
      msg: '연구원·R&D(직장인 유사) 균형형으로 맞췄습니다.',
    },
    self: {
      opt: '12',
      avg: '7.5',
      pes: '2',
      div: '5.5',
      setScwStart: null,
      msg: '매출·이익 변동 가정: 낙관·비관 폭을 넓혔습니다.',
    },
    civil: {
      opt: '9',
      avg: '6.5',
      pes: '4',
      div: '5.5',
      setScwStart: 'retireAge',
      msg: '보수적 수익률 + 「꺼내기 시작 나이」를 은퇴 나이({ra}세)에 맞췄습니다.',
    },
    retired: {
      opt: '6',
      avg: '5',
      pes: '3',
      div: '4.5',
      setScwStart: 'currentClamp65',
      msg: '은퇴 후 소득·지출 중심 가정 + 「꺼내기 시작 나이」를 현재 연령 기준으로 조정했습니다.',
    },
  };

  var JOB_SCENARIO_PRESET_BUTTONS = [
    { mode: 'employee', label: '직장인 · 균형' },
    { mode: 'researcher', label: '연구원·R&D · 균형' },
    { mode: 'self', label: '자영업 · 변동성↑' },
    { action: 'addSelfBizLumpExample', label: '자영업 · 사업정리 목돈(예시)' },
    { mode: 'civil', label: '공무원·공적연금 · 보수적' },
    { mode: 'retired', label: '은퇴·무직 · 소득형' },
    {
      action: 'applyJobScenarioPresetFromBasic',
      label: '기본정보 직업군에 맞추기',
      btnClass: 'btn btn-gold btn-sm',
      style: 'margin-left:auto;',
    },
  ];

  /** AI 탭 분석 중점 드롭다운 */
  var AI_FOCUS_OPTIONS = [
    { value: 'overall', label: '전반적 종합 분석' },
    { value: 'tax', label: '세금 최적화' },
    { value: 'div', label: '배당 전략 최적화' },
    { value: 'retire', label: '은퇴 가능성' },
    { value: 'isa', label: 'ISA 전략' },
    { value: 'loan', label: '대출·보험 최적화' },
  ];

  /** 계좌 추가 드롭다운: 그룹 + 행(퇴직IRP는 목록 제외 — 기본 제공) */
  var ACCOUNT_ADD_GROUPS = [
    {
      group: '절세 계좌',
      rows: [
        { type: 'ISA_BRK', label: 'ISA 중개형 — 비과세 200만원' },
        { type: 'ISA_GEN', label: 'ISA 일반형 — 비과세 200만원' },
        { type: 'ISA_WKR', label: 'ISA 서민형 — 비과세 400만원' },
        { type: 'PENSION_FUND', label: '연금저축펀드 — 세액공제 16.5/13.2%' },
        { type: 'PENSION_SEMA', label: '과학기술인공제 — 연구원·R&D 회원부담 등' },
        { type: 'PENSION_INS', label: '연금저축보험' },
        { type: 'IRP_ACCUM', label: '적립IRP — 추가 세액공제' },
      ],
    },
    {
      group: '일반',
      rows: [
        { type: 'STOCKS', label: '주식계좌' },
        { type: 'SUBSCRIPTION', label: '청약저축' },
        { type: 'CMA', label: 'CMA' },
        { type: 'DEPOSIT', label: '예금·적금' },
        { type: 'GENERAL', label: '일반계좌' },
      ],
    },
    {
      group: '복지·서민(요건 확인)',
      rows: [
        { type: 'HOPE_SAVE_I', label: '희망저축계좌 I' },
        { type: 'HOPE_SAVE_II', label: '희망저축계좌 II' },
        { type: 'DISABLED', label: '장애인전용저축' },
      ],
    },
    {
      group: '특수',
      rows: [
        { type: 'YELLOW_UMBRELLA', label: '노란우산공제 — 사업자 소득공제' },
        { type: 'YOUTH_LEAP', label: '청년도약계좌' },
        { type: 'CUSTOM', label: '사용자정의 ★' },
      ],
    },
  ];

  var ISA_TYPES = ['ISA_BRK', 'ISA_GEN', 'ISA_WKR'];

  function evalAccountAddRow(type, accounts) {
    var active = (accounts || []).filter(function (a) {
      return a.active;
    });
    if (ISA_TYPES.indexOf(type) >= 0) {
      var hasIsa = active.some(function (a) {
        return ISA_TYPES.indexOf(a.type) >= 0;
      });
      if (hasIsa) {
        return {
          disabled: true,
          title:
            '이미 ISA 유형 계좌가 있습니다. 실제 제도는 금융사당 ISA 1개이며, 시뮬에서도 중복 추가를 막았습니다.',
        };
      }
    }
    return {};
  }

  /** 맞춤 계좌 빠르게 추가 — 직업군별 제안 행 (flags: hasIsa, hasPen, …) */
  var JOB_ACCT_SUGGEST_ROWS = {
    retired: [
      { type: 'ISA_BRK', mo: 200000, rr: 6.5, skipIf: 'hasIsa' },
      { type: 'DEPOSIT', mo: 0, rr: 3, skipIf: 'hasFreeOrStock' },
    ],
    self: [
      { type: 'ISA_BRK', mo: 250000, rr: 7, skipIf: 'hasIsa' },
      { type: 'PENSION_FUND', mo: 350000, rr: 6.5, skipIf: 'hasPen' },
      { type: 'IRP_ACCUM', mo: 150000, rr: 6.5, skipIf: 'hasIrpAccum' },
      { type: 'YELLOW_UMBRELLA', mo: 100000, rr: 3.5, skipIf: 'hasYellow' },
    ],
    researcher: [
      { type: 'ISA_BRK', mo: 300000, rr: 7, skipIf: 'hasIsa' },
      { type: 'PENSION_SEMA', mo: 350000, rr: 6.5, skipIf: 'hasSema' },
      { type: 'IRP_ACCUM', mo: 200000, rr: 6.5, skipIf: 'hasIrpAccum' },
      { type: 'IRP_RETIRE', mo: 0, rr: 6.5, skipIf: 'hasIrpRet' },
    ],
    employee: [
      { type: 'ISA_BRK', mo: 300000, rr: 7, skipIf: 'hasIsa' },
      { type: 'PENSION_FUND', mo: 400000, rr: 6.5, skipIf: 'hasPen' },
      { type: 'IRP_ACCUM', mo: 200000, rr: 6.5, skipIf: 'hasIrpAccum' },
      { type: 'IRP_RETIRE', mo: 0, rr: 6.5, skipIf: 'hasIrpRet' },
    ],
  };

  function buildJobAcctSuggestList(jobType, flags) {
    var key = jobType === 'civil' ? 'employee' : jobType;
    var rows = JOB_ACCT_SUGGEST_ROWS[key];
    if (!rows) rows = JOB_ACCT_SUGGEST_ROWS.employee;
    var out = [];
    var i;
    for (i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r.skipIf && flags[r.skipIf]) continue;
      out.push({ type: r.type, mo: r.mo, rr: r.rr });
    }
    return out;
  }

  function buildAiFocusSelectHtml(currentValue) {
    var cv = currentValue == null ? '' : String(currentValue);
    var html = '';
    var i;
    for (i = 0; i < AI_FOCUS_OPTIONS.length; i++) {
      var o = AI_FOCUS_OPTIONS[i];
      var sel = o.value === cv ? ' selected' : '';
      html += '<option value="' + esc(o.value) + '"' + sel + '>' + esc(o.label) + '</option>';
    }
    return html;
  }

  var REFERENCE_HUB_SECTIONS = [
    {
      title: '법령 원문·통합검색',
      items: [
        {
          label: '국가법령정보센터',
          url: 'https://www.law.go.kr',
          law: '법령·행정규칙',
          note: '소득세법·조특법·근로자퇴직급여 보장법 등 원문·개정 이력',
        },
        {
          label: '국가법령정보센터 — 법령명 검색(예: 조세특례제한법)',
          url: 'https://www.law.go.kr/main.html',
          law: '검색 활용',
          note: 'ISA·연금저축·퇴직연금 등은 조특법·시행령·별표를 함께 확인',
        },
      ],
    },
    {
      title: '퇴직금·DC/DB·퇴직연금 (고용노동부·금융당국)',
      items: [
        {
          label: '고용노동부 노동포털 — 퇴직금 계산',
          url: 'https://labor.moel.go.kr/cmmt/calRtrmnt.do',
          law: '근로자퇴직급여 보장법·근로기준법',
          note: '법정 퇴직금 검증 후 본 시뮬 「직접 입력」에 반영',
        },
        {
          label: '고용노동부',
          url: 'https://www.moel.go.kr',
          law: '고용노동부',
          note: '퇴직급여·고용보험·일자리 정책',
        },
        {
          label: '금융위원회',
          url: 'https://www.fsc.go.kr',
          law: '금융위',
          note: '퇴직연금(DC·DB)·디폴트옵션·금융상품 감독 총괄(요지)',
        },
        {
          label: '금융감독원',
          url: 'https://www.fss.or.kr',
          law: '금감원',
          note: '전자공시·금융소비자 보호·분쟁조정 안내',
        },
        {
          label: '금융감독원 전자공시 시스템 DART',
          url: 'https://dart.fss.or.kr',
          law: '공시',
          note: '상장사·펀드 공시 자료 참고',
        },
      ],
    },
    {
      title: '국민연금·공적연금',
      items: [
        {
          label: '국민연금공단',
          url: 'https://www.nps.or.kr',
          law: '국민연금법',
          note: '가입·납부·예상연금 조회·공단 안내',
        },
        {
          label: '정부24 — 국민연금 예상 연금 모의계산',
          url: 'https://www.gov.kr/portal/service/serviceInfo/PTR000050238',
          law: '국민연금법',
          note: '예상 수령액을 기본정보 입력값과 맞추기',
        },
        {
          label: '정부24',
          url: 'https://www.gov.kr',
          law: '정부 포털',
          note: '민원·제도 안내 통합 검색',
        },
      ],
    },
    {
      title: '세금·홈택스·연금소득 (국세청)',
      items: [
        {
          label: '국세청',
          url: 'https://www.nts.go.kr',
          law: '소득세법·조세특례제한법',
          note: '세법 해설·서식·FAQ(확정 세액은 홈택스·신고 결과)',
        },
        {
          label: '홈택스',
          url: 'https://www.hometax.go.kr',
          law: '국세청 전자세금',
          note: '연말정산·종합소득·납세 조회',
        },
      ],
    },
    {
      title: '4대보험·건강보험',
      items: [
        {
          label: '국민건강보험공단',
          url: 'https://www.nhis.or.kr',
          law: '국민건강보험법',
          note: '건강보험료·요양·자격 확인',
        },
        {
          label: '근로복지공단',
          url: 'https://www.kcomwel.or.kr',
          law: '산재·고용보험',
          note: '산재보험·고용보험 등(업무 범위는 공단 안내)',
        },
      ],
    },
    {
      title: 'ISA·펀드·투자 (금융투자협회·거래소)',
      items: [
        {
          label: '펀드정보 One-Click',
          url: 'https://fund.kofia.or.kr/index/index.html',
          law: '금융투자협회',
          note: '펀드 위험등급·설명서·수익률(참고)',
        },
        {
          label: '협회 법규정보 — 표준투자권유준칙',
          url: 'https://law.kofia.or.kr',
          law: '표준투자권유준칙',
          note: '제1~제6위험등급 정의',
        },
        {
          label: '한국거래소',
          url: 'https://www.krx.co.kr',
          law: '시장 운영',
          note: '시장·상장·투자자 보호 안내',
        },
      ],
    },
    {
      title: '연구·R&D·사업자 공제 (해당 시)',
      items: [
        {
          label: '정부24 — 통합 포털',
          url: 'https://www.gov.kr',
          law: '제도별 상이',
          note: '검색으로 과학기술인공제·퇴직연금 등 민원·안내 연결',
        },
        {
          label: '노란우산공제',
          url: 'https://www.8899.or.kr',
          law: '조특법 §86의3',
          note: '소득공제 한도·가입 요건·납입 한도',
        },
        {
          label: '소상공인24',
          url: 'https://www.sbiz24.kr',
          law: '소상공인·노란우산 등',
          note: '노란우산공제·소상공인 제도(요건은 기관 안내)',
        },
      ],
    },
    {
      title: '은퇴 인출 연구·해외 시뮬레이터 (성공 확률 패널 근거)',
      items: [
        { label: 'Bengen (1994) — Determining Withdrawal Rates Using Historical Data', url: 'https://www.financialplanningassociation.org/sites/default/files/2021-04/MAR04%20Determining%20Withdrawal%20Rates%20Using%20Historical%20Data.pdf', law: '논문', note: '4% 규칙의 출발점' },
        { label: 'Trinity Study (Cooley·Hubbard·Walz, 1998)', url: 'https://www.aaii.com/journal/article/retirement-savings-choosing-a-withdrawal-rate-that-is-sustainable', law: '논문', note: '인출률별 포트폴리오 생존 확률' },
        { label: 'Guyton & Klinger (2006) — Decision Rules (가드레일)', url: 'https://www.financialplanningassociation.org/article/journal/MAR06-decision-rules-and-maximum-initial-withdrawal-rates', law: '논문', note: '인출률 ±20% 경계에서 생활비 10% 조정' },
        { label: 'Early Retirement Now — Safe Withdrawal Rate 시리즈', url: 'https://earlyretirementnow.com/safe-withdrawal-rate-series/', law: '연구 블로그', note: '수익률 순서 위험·장기 은퇴' },
        { label: 'FI Calc (웹 계산기)', url: 'https://ficalc.app', law: '웹', note: '과거 시퀀스 백테스트·다양한 인출 전략' },
        { label: 'cFIREsim (오픈소스)', url: 'https://github.com/boknows/cFIREsim-open', law: 'GitHub', note: '역사적·몬테카를로 시뮬' },
        { label: 'Open Social Security (오픈소스)', url: 'https://github.com/MikePiper/open-social-security', law: 'GitHub', note: '공적연금 수령 시점 최적화(국민연금 연기수령 비교 아이디어)' },
      ],
    },
    {
      title: '복지·서민금융 (요건 확인)',
      items: [
        {
          label: '복지로',
          url: 'https://www.bokjiro.go.kr',
          law: '복지부 연계',
          note: '희망저축 등 복지·서민 금융 안내(제도별 요건 확인)',
        },
      ],
    },
  ];

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/"/g, '&quot;');
  }

  function htmlReferenceHub() {
    var html = '';
    html +=
      '<p class="legal-asof-note" style="margin:0 0 10px 0;line-height:1.55;">아래 링크는 <b>검증·학습용</b>입니다. 본 시뮬은 브라우저에서만 계산하며, ' +
      '공식 기관 값과 다를 수 있습니다. ' +
      AS_OF_NOTE +
      '</p>';
    html +=
      '<div class="ref-hub-scroll" style="max-height:min(58vh,520px);overflow-y:auto;padding-right:8px;">';
    REFERENCE_HUB_SECTIONS.forEach(function (sec) {
      html += '<div style="margin-bottom:12px;">';
      html +=
        '<div style="font-weight:700;font-size:12px;color:var(--gold);margin-bottom:6px;">' +
        esc(sec.title) +
        '</div>';
      html += '<ul style="margin:0;padding-left:1.15em;line-height:1.65;font-size:11px;color:var(--t2);">';
      sec.items.forEach(function (it) {
        html += '<li style="margin-bottom:4px;">';
        html +=
          '<a href="' +
          esc(it.url) +
          '" target="_blank" rel="noopener noreferrer" style="color:var(--blue);">' +
          esc(it.label) +
          '</a>';
        if (it.law) {
          html +=
            ' <span class="legal-asof-note" style="font-size:10px;">(' + esc(it.law) + ')</span>';
        }
        if (it.note) {
          html += ' — ' + esc(it.note);
        }
        html += '</li>';
      });
      html += '</ul></div>';
    });
    html += '</div>';
    return html;
  }

  function buildNewAcctSelectHtml(accounts) {
    var html = '<option value="">-- 계좌 유형 선택 --</option>';
    ACCOUNT_ADD_GROUPS.forEach(function (g) {
      html += '<optgroup label="' + esc(g.group) + '">';
      g.rows.forEach(function (row) {
        var st = evalAccountAddRow(row.type, accounts);
        if (st.omit) return;
        var dis = st.disabled ? ' disabled' : '';
        var tit = st.title ? ' title="' + esc(st.title) + '"' : '';
        html +=
          '<option value="' +
          esc(row.type) +
          '"' +
          dis +
          tit +
          '>' +
          esc(row.label) +
          '</option>';
      });
      html += '</optgroup>';
    });
    return html;
  }

  global.REGULATORY_REF = {
    REVIEW_STAMP: REVIEW_STAMP,
    FILE_NOTE:
      '법규 요약은 regulatory-reference.js 한 파일에 모았습니다. 개정 시 이 파일과 REVIEW_STAMP를 우선 갱신하세요.',
    FUND_RISK_GRADE_LABELS: FUND_RISK_GRADE_LABELS,
    FUND_RISK_GRADE_REF_RR: FUND_RISK_GRADE_REF_RR,
    DEFAULT_OPTION_GRADE_REF_RR: DEFAULT_OPTION_GRADE_REF_RR,
    APP_NAV_TABS: APP_NAV_TABS,
    JOB_TYPE_OPTIONS: JOB_TYPE_OPTIONS,
    jobTypeScenarioHintLabel: jobTypeScenarioHintLabel,
    JOB_SCENARIO_PRESETS: JOB_SCENARIO_PRESETS,
    JOB_SCENARIO_PRESET_BUTTONS: JOB_SCENARIO_PRESET_BUTTONS,
    AI_FOCUS_OPTIONS: AI_FOCUS_OPTIONS,
    ACCOUNT_ADD_GROUPS: ACCOUNT_ADD_GROUPS,
    ISA_TYPES: ISA_TYPES,
    evalAccountAddRow: evalAccountAddRow,
    buildJobAcctSuggestList: buildJobAcctSuggestList,
    htmlReferenceHub: htmlReferenceHub,
    buildNewAcctSelectHtml: buildNewAcctSelectHtml,
    buildAiFocusSelectHtml: buildAiFocusSelectHtml,
    buildAIRegulatoryBlock: buildAIRegulatoryBlock,
    htmlDefaultOptionBlock: htmlDefaultOptionBlock,
    buildJobAcctGuideHtml: buildJobAcctGuideHtml,
    REFERENCE_HUB_SECTIONS: REFERENCE_HUB_SECTIONS,
  };
})(typeof window !== 'undefined' ? window : this);
