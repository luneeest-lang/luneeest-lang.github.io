const { test } = require('node:test');
const assert = require('node:assert/strict');
const { weeklyHolidayPay, parentalLeavePay } = require('../../src/logic/finance');
const { brokerageFee, carTax, militarySavings } = require('../../src/logic/living');

// 주휴수당: 근로기준법 제55조, 제18조 제3항. 주휴시간 = 1주 소정근로시간 / 40 x 8
test('주 40시간이면 주휴시간 8시간, 주휴수당은 시급 x 8', () => {
  const r = weeklyHolidayPay({ hourly: 10320, daysPerWeek: 5, hoursPerDay: 8 });
  assert.equal(r.weeklyHours, 40);
  assert.equal(r.holidayHours, 8);
  assert.equal(r.weeklyHolidayPay, 82560);
  assert.equal(r.monthlyHolidayPay, 358743);
  assert.equal(r.monthlyPay, 2156880);
});

test('주 20시간이면 주휴시간 4시간', () => {
  const r = weeklyHolidayPay({ hourly: 10700, daysPerWeek: 5, hoursPerDay: 4 });
  assert.equal(r.weeklyHours, 20);
  assert.equal(r.holidayHours, 4);
  assert.equal(r.weeklyHolidayPay, 42800);
  assert.equal(r.eligible, true);
});

test('주 15시간 미만이면 주휴수당이 없다', () => {
  const r = weeklyHolidayPay({ hourly: 10320, daysPerWeek: 2, hoursPerDay: 7 });
  assert.equal(r.weeklyHours, 14);
  assert.equal(r.eligible, false);
  assert.equal(r.weeklyHolidayPay, 0);
});

test('주휴수당 입력 오류', () => {
  assert.equal(weeklyHolidayPay({ hourly: 0, daysPerWeek: 5, hoursPerDay: 8 }).error, 'invalid_wage');
  assert.equal(weeklyHolidayPay({ hourly: 10320, daysPerWeek: 8, hoursPerDay: 8 }).error, 'invalid_days');
  assert.equal(weeklyHolidayPay({ hourly: 10320, daysPerWeek: 6, hoursPerDay: 8 }).error, 'over_40');
});

// 육아휴직 급여: 고용보험법 시행령 제95조, 제95조의3
test('일반 육아휴직 12개월: 1~3개월 250만, 4~6개월 200만, 7개월부터 80% 160만 상한', () => {
  const r = parentalLeavePay({ monthlyWage: 3000000, months: 12, type: 'standard' });
  assert.deepEqual(r.monthly.slice(0, 7), [2500000, 2500000, 2500000, 2000000, 2000000, 2000000, 1600000]);
  assert.equal(r.total, 2500000 * 3 + 2000000 * 3 + 1600000 * 6);
  assert.deepEqual(r.segments, [
    { from: 1, to: 3, amount: 2500000 },
    { from: 4, to: 6, amount: 2000000 },
    { from: 7, to: 12, amount: 1600000 },
  ]);
});

test('통상임금이 낮으면 하한 70만 원, 7개월부터는 80%', () => {
  const r = parentalLeavePay({ monthlyWage: 1500000, months: 8, type: 'standard' });
  assert.deepEqual(r.monthly, [1500000, 1500000, 1500000, 1500000, 1500000, 1500000, 1200000, 1200000]);
  const low = parentalLeavePay({ monthlyWage: 600000, months: 1, type: 'standard' });
  assert.equal(low.monthly[0], 700000);
});

test('6+6 부모 함께 육아휴직: 상한 250·250·300·350·400·450만 원', () => {
  const r = parentalLeavePay({ monthlyWage: 5000000, months: 6, type: 'both' });
  assert.deepEqual(r.monthly, [2500000, 2500000, 3000000, 3500000, 4000000, 4500000]);
  assert.equal(r.total, 20000000);
});

test('한부모는 1~3개월 상한 300만 원', () => {
  const r = parentalLeavePay({ monthlyWage: 3500000, months: 4, type: 'single' });
  assert.deepEqual(r.monthly, [3000000, 3000000, 3000000, 2000000]);
});

test('육아휴직 입력 오류', () => {
  assert.equal(parentalLeavePay({ monthlyWage: 0, months: 3, type: 'standard' }).error, 'invalid_wage');
  assert.equal(parentalLeavePay({ monthlyWage: 3000000, months: 19, type: 'standard' }).error, 'invalid_months');
  assert.equal(parentalLeavePay({ monthlyWage: 3000000, months: 2.5, type: 'standard' }).error, 'invalid_months');
});

// 중개보수: 공인중개사법 시행규칙 제20조, 별표 1·2
test('주택 매매 5억 원은 0.4%로 200만 원', () => {
  const r = brokerageFee({ deal: 'sale', property: 'house', amount: 500000000 });
  assert.equal(r.base, 500000000);
  assert.equal(r.ratePercent, 0.4);
  assert.equal(r.fee, 2000000);
  assert.equal(r.feeWithVat, 2200000);
});

test('주택 매매 1억 원은 0.5%지만 한도 80만 원', () => {
  const r = brokerageFee({ deal: 'sale', property: 'house', amount: 180000000 });
  assert.equal(r.fee, 800000);
  assert.equal(r.cap, 800000);
});

test('주택 매매 구간 경계: 9억 원은 0.5%, 15억 원은 0.7%', () => {
  assert.equal(brokerageFee({ deal: 'sale', property: 'house', amount: 900000000 }).fee, 4500000);
  assert.equal(brokerageFee({ deal: 'sale', property: 'house', amount: 1500000000 }).fee, 10500000);
});

test('주택 전세 3억 원은 0.3%로 90만 원', () => {
  assert.equal(brokerageFee({ deal: 'lease', property: 'house', amount: 300000000 }).fee, 900000);
});

test('월세 거래금액은 보증금 + 월세 x 100, 5천만 원 미만이면 x 70', () => {
  const big = brokerageFee({ deal: 'monthly', property: 'house', amount: 10000000, rent: 500000 });
  assert.equal(big.base, 60000000);
  assert.equal(big.fee, 240000);
  const small = brokerageFee({ deal: 'monthly', property: 'house', amount: 5000000, rent: 400000 });
  assert.equal(small.base, 33000000);
  assert.equal(small.fee, 165000);
});

test('오피스텔은 매매 0.5%, 임대 0.4%, 그 밖의 부동산은 0.9%', () => {
  assert.equal(brokerageFee({ deal: 'sale', property: 'officetel', amount: 200000000 }).fee, 1000000);
  assert.equal(brokerageFee({ deal: 'lease', property: 'officetel', amount: 200000000 }).fee, 800000);
  assert.equal(brokerageFee({ deal: 'sale', property: 'other', amount: 200000000 }).fee, 1800000);
});

test('중개보수 입력 오류', () => {
  assert.equal(brokerageFee({ deal: 'sale', property: 'house', amount: 0 }).error, 'invalid_amount');
  assert.equal(brokerageFee({ deal: 'monthly', property: 'house', amount: 10000000, rent: -1 }).error, 'invalid_rent');
});

// 자동차세: 지방세법 제127조, 제128조, 제150조, 제151조, 시행령 제122조, 제125조
test('1,998cc 2022년 3월 등록 차는 2027년 차령 6년, 20% 경감', () => {
  const r = carTax({ fuel: 'engine', cc: 1998, registered: '2022-03-10', year: 2027 });
  assert.equal(r.baseAnnual, 399600);
  assert.equal(r.ageFirst, 6);
  assert.equal(r.ageSecond, 6);
  assert.equal(r.firstHalf.tax, 159840);
  assert.equal(r.firstHalf.education, 47950);
  assert.equal(r.firstHalf.total, 207790);
  assert.equal(r.annualTotal, 415580);
  assert.equal(r.prepay.total, 396560);
});

test('배기량 구간: 1,000cc 이하 80원, 1,600cc 이하 140원', () => {
  assert.equal(carTax({ fuel: 'engine', cc: 998, registered: '2026-01-01', year: 2026 }).baseAnnual, 79840);
  assert.equal(carTax({ fuel: 'engine', cc: 1598, registered: '2026-01-01', year: 2026 }).baseAnnual, 223720);
});

test('차령은 12년을 넘어도 12년으로 보아 최대 50% 경감', () => {
  const r = carTax({ fuel: 'engine', cc: 2000, registered: '2010-05-01', year: 2027 });
  assert.equal(r.ageFirst, 18);
  assert.equal(r.firstHalf.tax, 100000);
});

test('하반기에 등록한 차는 1기분 차령이 1년 적다', () => {
  const r = carTax({ fuel: 'engine', cc: 2000, registered: '2024-08-01', year: 2027 });
  assert.equal(r.ageFirst, 3);
  assert.equal(r.ageSecond, 4);
  assert.equal(r.firstHalf.tax, 190000);
  assert.equal(r.secondHalf.tax, 180000);
});

test('전기차는 차령과 관계없이 연 10만 원 + 지방교육세 30%', () => {
  const r = carTax({ fuel: 'electric', cc: null, registered: '2015-01-01', year: 2027 });
  assert.equal(r.baseAnnual, 100000);
  assert.equal(r.firstHalf.total, 65000);
  assert.equal(r.annualTotal, 130000);
});

test('연 자동차세 10만 원 이하는 6월에 한꺼번에 내고 2기분의 5%를 뺀다', () => {
  const r = carTax({ fuel: 'electric', cc: null, registered: '2015-01-01', year: 2027 });
  assert.deepEqual(r.juneLump, { tax: 97500, education: 29250, total: 126750 });
  assert.equal(carTax({ fuel: 'engine', cc: 1998, registered: '2022-03-10', year: 2027 }).juneLump, null);
});

test('자동차세 입력 오류', () => {
  assert.equal(carTax({ fuel: 'engine', cc: 0, registered: '2022-01-01', year: 2027 }).error, 'invalid_cc');
  assert.equal(carTax({ fuel: 'engine', cc: 1998, registered: '2028-01-01', year: 2027 }).error, 'invalid_date');
});

// 장병내일준비적금: 국방부 안내 (개인 월 55만 원, 원금 100% 매칭, 이자 비과세)
test('월 40만 원 18개월 5%면 이자 28.5만 원, 매칭 720만 원 (국방부 예시)', () => {
  const r = militarySavings({ monthly: 400000, months: 18, ratePercent: 5, matchPercent: 100 });
  assert.equal(r.principal, 7200000);
  assert.equal(r.interest, 285000);
  assert.equal(r.matching, 7200000);
  assert.equal(r.total, 14685000);
});

test('월 55만 원 18개월 5%', () => {
  const r = militarySavings({ monthly: 550000, months: 18, ratePercent: 5, matchPercent: 100 });
  assert.equal(r.interest, 391875);
  assert.equal(r.total, 20191875);
});

test('적금 입력 오류', () => {
  assert.equal(militarySavings({ monthly: 600000, months: 18, ratePercent: 5, matchPercent: 100 }).error, 'over_limit');
  assert.equal(militarySavings({ monthly: 0, months: 18, ratePercent: 5, matchPercent: 100 }).error, 'invalid_amount');
  assert.equal(militarySavings({ monthly: 300000, months: 25, ratePercent: 5, matchPercent: 100 }).error, 'invalid_months');
});
