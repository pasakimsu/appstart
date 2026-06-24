import { BojogumRecord } from './types';

export const INITIAL_RECORDS: BojogumRecord[] = [
  {
    id: "1",
    type: "sent",
    eventType: "wedding",
    name: "김철수 과장 (직장)",
    amount: 100000,
    date: "2025-10-18",
    relationship: "직장 동료 / 상사",
    memo: "대검찰정 웨딩홀, 동반 참석해서 식사함. AI 보조금 추천받아 10만원 정성 표시.",
    attended: true,
    mealOption: "eat"
  },
  {
    id: "2",
    type: "sent",
    eventType: "funeral",
    name: "이영희 (고교 친구)",
    amount: 150000,
    date: "2025-11-05",
    relationship: "절친한 친구",
    memo: "서울 아산병원 상가. 삼가 고인의 명복을 빕니다.",
    attended: true,
    mealOption: "none"
  },
  {
    id: "3",
    type: "received",
    eventType: "wedding",
    name: "박지수 대리 (전 직장)",
    amount: 100000,
    date: "2026-02-14",
    relationship: "직장 동료",
    memo: "내 결혼식 축의금으로 보냄. 감사함.",
    attended: true,
    mealOption: "eat"
  },
  {
    id: "4",
    type: "sent",
    eventType: "birthday",
    name: "최민호 (사촌 형)",
    amount: 200000,
    date: "2026-03-20",
    relationship: "가까운 친척",
    memo: "첫 돌잔치 축하금. 돌반지 대신 현금으로 전달.",
    attended: true,
    mealOption: "with_guest"
  },
  {
    id: "5",
    type: "received",
    eventType: "funeral",
    name: "김철수 과장 (직장)",
    amount: 50000,
    date: "2026-04-10",
    relationship: "직장 동료 / 상사",
    memo: "내 친조모상 조의금.",
    attended: false,
    mealOption: "none"
  },
  {
    id: "6",
    type: "sent",
    eventType: "wedding",
    name: "한상우 (대학 동창)",
    amount: 50000,
    date: "2026-05-12",
    relationship: "보통 친구",
    memo: "부산 야외 예식장이라 먼 길이라 못 가고 송금만 함.",
    attended: false,
    mealOption: "none"
  },
  {
    id: "7",
    type: "received",
    eventType: "wedding",
    name: "이영희 (고교 친구)",
    amount: 200000,
    date: "2026-02-14",
    relationship: "절친한 친구",
    memo: "내 결혼식 축의금. 역시 절친이라 두둑하게 보냄.",
    attended: true,
    mealOption: "eat"
  }
];
