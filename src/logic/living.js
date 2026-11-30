// Real estate brokerage fees, car tax and the soldiers' savings plan.

// Licensed Real Estate Agents Act Enforcement Rule Article 20 and Tables 1 and 2
// (as amended 2026-08-11). Each row: [upper bound (exclusive), rate in 1/1000, cap in won].
const HOUSE_RATES = {
  sale: [
    [50000000, 6, 250000],
    [200000000, 5, 800000],
    [900000000, 4, null],
    [1200000000, 5, null],
    [1500000000, 6, null],
    [Infinity, 7, null],
  ],
  lease: [
    [50000000, 5, 200000],
    [100000000, 4, 300000],
    [600000000, 3, null],
    [1200000000, 4, null],
    [1500000000, 5, null],
    [Infinity, 6, null],
  ],
};
const OFFICETEL_RATES = { sale: 5, lease: 4 };
const OTHER_RATE = 9;

function brokerageFee({ deal, property, amount, rent = 0 }) {
  if (!Number.isFinite(amount) || amount <= 0) return { error: 'invalid_amount' };
  if (deal === 'monthly' && (!Number.isFinite(rent) || rent < 0)) return { error: 'invalid_rent' };
  if (!['sale', 'lease', 'monthly'].includes(deal)) return { error: 'invalid_deal' };
  // Article 20(5)1: deposit + monthly rent x 100, or x 70 when that sum is under 50 million won.
  let base = amount;
  if (deal === 'monthly') {
    base = amount + rent * 100;
    if (base < 50000000) base = amount + rent * 70;
  }
  const kind = deal === 'sale' ? 'sale' : 'lease';
  let perMille;
  let cap = null;
  if (property === 'house') {
    const row = HOUSE_RATES[kind].find(([upper]) => base < upper);
    [, perMille, cap] = row;
  } else if (property === 'officetel') {
    perMille = OFFICETEL_RATES[kind];
  } else if (property === 'other') {
    perMille = OTHER_RATE;
  } else {
    return { error: 'invalid_property' };
  }
  const raw = Math.floor((base * perMille) / 1000);
  const fee = cap === null ? raw : Math.min(raw, cap);
  return {
    error: null,
    base,
    ratePercent: perMille / 10,
    cap,
    fee,
    feeWithVat: Math.floor(fee * 1.1),
  };
}

// Local Tax Act Article 127(1): non-business passenger cars pay per cc a year; electric and
// other passenger cars pay 100,000 won. Article 127(1)2 cuts 5% a year from age 3 to age 12.
// Article 151(1)7: local education tax is 30% of the car tax. Amounts drop units below 10 won.
const CC_RATES = [
  [1000, 80],
  [1600, 140],
  [Infinity, 200],
];
const PREPAY_RATE = 0.05; // Enforcement Decree Article 125(6)

function floor10(value) {
  return Math.floor(value / 10 + 1e-9) * 10;
}

// Enforcement Decree Article 122(2): the age counts the start year as year 1; a car whose
// start date falls in July to December is one year younger for the first half.
function carAge(registered, year, half) {
  const startYear = Number(registered.slice(0, 4));
  const startMonth = Number(registered.slice(5, 7));
  const age = year - startYear + 1;
  return startMonth >= 7 && half === 1 ? age - 1 : age;
}

function carTax({ fuel, cc, registered, year }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(registered || '')) return { error: 'invalid_date' };
  if (Number(registered.slice(0, 4)) > year) return { error: 'invalid_date' };
  let baseAnnual;
  if (fuel === 'electric') {
    baseAnnual = 100000;
  } else {
    if (!Number.isFinite(cc) || cc <= 0 || cc > 20000) return { error: 'invalid_cc' };
    const [, perCc] = CC_RATES.find(([upper]) => cc <= upper);
    baseAnnual = Math.round(cc) * perCc;
  }
  const halves = [1, 2].map((half) => {
    const age = Math.max(1, carAge(registered, year, half));
    const counted = Math.min(age, 12);
    let tax = baseAnnual / 2;
    if (fuel !== 'electric' && counted >= 3) tax -= (baseAnnual / 2) * 0.05 * (counted - 2);
    tax = floor10(tax);
    const education = floor10(tax * 0.3);
    return { age, tax, education, total: tax + education };
  });
  const [firstHalf, secondHalf] = halves;
  const annualTax = firstHalf.tax + secondHalf.tax;
  // Article 128(3): paying the whole year in January takes off the tax for February 1 to
  // December 31 times the 5% rate.
  const yearDays = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365;
  const daysAfterJanuary = yearDays - 31;
  const prepayTax = floor10(annualTax - (annualTax * daysAfterJanuary * PREPAY_RATE) / yearDays);
  const prepayEducation = floor10(prepayTax * 0.3);
  // Article 128(4): a yearly car tax of 100,000 won or less may be billed in full in June,
  // less 5% of the second-half tax.
  let juneLump = null;
  if (annualTax <= 100000) {
    const tax = floor10(annualTax - secondHalf.tax * PREPAY_RATE);
    const education = floor10(tax * 0.3);
    juneLump = { tax, education, total: tax + education };
  }
  return {
    error: null,
    juneLump,
    baseAnnual,
    ageFirst: firstHalf.age,
    ageSecond: secondHalf.age,
    firstHalf,
    secondHalf,
    annualTax,
    annualEducation: firstHalf.education + secondHalf.education,
    annualTotal: firstHalf.total + secondHalf.total,
    prepay: { tax: prepayTax, education: prepayEducation, total: prepayTax + prepayEducation },
  };
}

// Ministry of National Defense: up to 550,000 won a month per person since January 2025,
// a government match of 100% of the principal since 2024, and tax-free interest.
// Installment savings earn simple interest on each deposit for the months it stays.
const SAVINGS_LIMIT = 550000;

function militarySavings({ monthly, months, ratePercent, matchPercent = 100 }) {
  if (!Number.isFinite(monthly) || monthly <= 0) return { error: 'invalid_amount' };
  if (monthly > SAVINGS_LIMIT) return { error: 'over_limit' };
  if (!Number.isInteger(months) || months < 1 || months > 24) return { error: 'invalid_months' };
  if (!Number.isFinite(ratePercent) || ratePercent < 0 || ratePercent > 20) return { error: 'invalid_rate' };
  const principal = monthly * months;
  const interest = Math.round((monthly * (ratePercent / 100 / 12) * months * (months + 1)) / 2);
  const matching = Math.round((principal * matchPercent) / 100);
  return { error: null, principal, interest, matching, total: principal + interest + matching };
}

const api = { brokerageFee, carTax, militarySavings };
if (typeof module !== 'undefined') module.exports = api;
if (typeof window !== 'undefined') window.ToolLogic = Object.assign(window.ToolLogic || {}, api);
