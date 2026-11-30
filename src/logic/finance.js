function roundTo(value, decimals) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function monthlyPayment({ principal, annualRatePercent, months, decimals = 0 }) {
  const monthlyRate = annualRatePercent / 100 / 12;
  const rawPayment =
    monthlyRate === 0
      ? principal / months
      : (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
        (Math.pow(1 + monthlyRate, months) - 1);
  const payment = roundTo(rawPayment, decimals);
  const totalPayment = monthlyRate === 0 ? roundTo(principal, decimals) : roundTo(payment * months, decimals);
  return { payment, totalPayment, totalInterest: roundTo(totalPayment - principal, decimals) };
}

function equalPaymentRows({ principal, annualRatePercent, months, decimals }) {
  const monthlyRate = annualRatePercent / 100 / 12;
  const { payment } = monthlyPayment({ principal, annualRatePercent, months, decimals });
  const rows = [];
  let balance = principal;
  for (let month = 1; month <= months; month += 1) {
    let interest = roundTo(balance * monthlyRate, decimals);
    let principalPart = roundTo(payment - interest, decimals);
    let amount = payment;
    if (month === months) {
      principalPart = roundTo(balance, decimals);
      if (monthlyRate === 0) {
        amount = principalPart;
        interest = 0;
      } else {
        interest = roundTo(amount - principalPart, decimals);
      }
    }
    balance = roundTo(balance - principalPart, decimals);
    rows.push({ month, payment: amount, principal: principalPart, interest, balance });
  }
  const totalPayment = roundTo(rows.reduce((sum, row) => sum + row.payment, 0), decimals);
  return { rows, totalPayment, totalInterest: roundTo(totalPayment - principal, decimals) };
}

function equalPrincipalRows({ principal, annualRatePercent, months, decimals }) {
  const monthlyRate = annualRatePercent / 100 / 12;
  const principalPart = principal / months;
  const rows = [];
  let balance = principal;
  let interestTotal = 0;
  for (let month = 1; month <= months; month += 1) {
    const interest = balance * monthlyRate;
    interestTotal += interest;
    balance -= principalPart;
    rows.push({
      month,
      payment: roundTo(principalPart + interest, decimals),
      principal: roundTo(principalPart, decimals),
      interest: roundTo(interest, decimals),
      balance: roundTo(Math.max(balance, 0), decimals),
    });
  }
  const totalInterest = roundTo(interestTotal, decimals);
  return { rows, totalPayment: roundTo(principal + totalInterest, decimals), totalInterest };
}

function bulletRows({ principal, annualRatePercent, months, decimals }) {
  const interest = (principal * annualRatePercent) / 100 / 12;
  const rows = [];
  for (let month = 1; month <= months; month += 1) {
    const last = month === months;
    rows.push({
      month,
      payment: roundTo(interest + (last ? principal : 0), decimals),
      principal: last ? roundTo(principal, decimals) : 0,
      interest: roundTo(interest, decimals),
      balance: last ? 0 : roundTo(principal, decimals),
    });
  }
  const totalInterest = roundTo(interest * months, decimals);
  return { rows, totalPayment: roundTo(principal + totalInterest, decimals), totalInterest };
}

function loanSchedule({ principal, annualRatePercent, months, method = 'equalPayment', decimals = 0 }) {
  const build = { equalPayment: equalPaymentRows, equalPrincipal: equalPrincipalRows, bullet: bulletRows }[method];
  if (!build) {
    throw new RangeError(`unknown method: ${method}`);
  }
  const result = build({ principal, annualRatePercent, months, decimals });
  return {
    ...result,
    firstPayment: result.rows[0].payment,
    lastPayment: result.rows[result.rows.length - 1].payment,
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

function parseYmd(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const time = Date.UTC(year, month - 1, day);
  const date = new Date(time);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  return time;
}

function toYmd(time) {
  const date = new Date(time);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function monthsBefore(time, months) {
  const date = new Date(time);
  const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - months, 1));
  const year = first.getUTCFullYear();
  const month = first.getUTCMonth();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay));
}

function severancePeriod({ hireDate, leaveDate }) {
  const hire = parseYmd(hireDate);
  const leave = parseYmd(leaveDate);
  if (hire === null || leave === null) {
    return { error: 'invalid_date' };
  }
  if (leave <= hire) {
    return { error: 'leave_before_hire' };
  }
  const start = monthsBefore(leave, 3);
  return {
    error: null,
    periodStart: toYmd(start),
    periodEnd: toYmd(leave - DAY_MS),
    daysLast3Months: Math.round((leave - start) / DAY_MS),
    daysWorked: Math.round((leave - hire) / DAY_MS),
  };
}

function severancePay({ wagesLast3Months, daysLast3Months, daysWorked, annualBonus = 0, annualLeavePay = 0 }) {
  if (daysLast3Months <= 0 || daysWorked <= 0) {
    throw new RangeError('days must be greater than 0');
  }
  const wageBase = wagesLast3Months + (annualBonus * 3) / 12 + (annualLeavePay * 3) / 12;
  const averageDailyWage = wageBase / daysLast3Months;
  const severance = Math.round((averageDailyWage * 30 * daysWorked) / 365);
  return { wageBase, averageDailyWage, severance, eligible: daysWorked >= 365 };
}

// Weeks per month as MOEL uses it: 365 days ÷ 7 ÷ 12. A 40-hour week plus 8 paid
// holiday hours gives 48 × 4.345 = 208.57, which MOEL rounds to 209 hours.
const WEEKS_PER_MONTH = 365 / 7 / 12;

function convertWage({ mode, amount, weeklyHours, includeHoliday }) {
  if (!Number.isFinite(weeklyHours) || weeklyHours <= 0 || weeklyHours > 40) {
    return { error: 'invalid_hours' };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: 'invalid_amount' };
  }
  // Paid weekly holiday applies from 15 contractual hours a week, in proportion to a 40-hour week.
  const holidayHours = includeHoliday && weeklyHours >= 15 ? (weeklyHours / 40) * 8 : 0;
  const monthlyHours = Math.round((weeklyHours + holidayHours) * WEEKS_PER_MONTH);
  let hourly;
  let monthly;
  if (mode === 'hourlyToMonthly') {
    hourly = amount;
    monthly = Math.round(hourly * monthlyHours);
  } else if (mode === 'monthlyToHourly') {
    monthly = amount;
    hourly = Math.round(monthly / monthlyHours);
  } else {
    return { error: 'invalid_mode' };
  }
  return {
    error: null,
    hourly,
    monthly,
    annual: monthly * 12,
    monthlyHours,
    holidayHours,
    weeklyHolidayPay: Math.round(hourly * holidayHours),
  };
}

// Hourly minimum wage by the year of the last working day (MOEL notices).
const MINIMUM_WAGE = { 2026: 10320, 2027: 10700 };
// Employment Insurance Act Enforcement Decree Article 68: the daily wage used for
// the benefit is capped at 113,500 won, so the benefit tops out at 68,100 won.
const BENEFIT_WAGE_CAP = 113500;
// Employment Insurance Act Table 1, for people leaving on or after 2019-10-01:
// [under 50, 50 or older or disabled] by insured period.
const BENEFIT_DAYS = {
  under1: [120, 120],
  '1to3': [150, 180],
  '3to5': [180, 210],
  '5to10': [210, 240],
  '10plus': [240, 270],
};

function unemploymentBenefit({ lastWorkDay, wagesLast3Months, dailyHours, olderOrDisabled, insuredBand }) {
  const last = parseYmd(lastWorkDay);
  if (last === null) {
    return { error: 'invalid_date' };
  }
  const minimumWage = MINIMUM_WAGE[new Date(last).getUTCFullYear()];
  if (!minimumWage) {
    return { error: 'unsupported_year' };
  }
  if (!Number.isFinite(wagesLast3Months) || wagesLast3Months <= 0) {
    return { error: 'invalid_wages' };
  }
  if (!Number.isFinite(dailyHours) || dailyHours <= 0 || dailyHours > 8) {
    return { error: 'invalid_hours' };
  }
  const days = BENEFIT_DAYS[insuredBand];
  if (!days) {
    return { error: 'invalid_band' };
  }
  const leave = last + DAY_MS;
  const start = monthsBefore(leave, 3);
  const periodDays = Math.round((leave - start) / DAY_MS);
  const averageDailyWage = wagesLast3Months / periodDays;
  // Article 46: 60% of the base daily wage, but never below 80% of the minimum wage
  // for the contractual daily hours, even when that is above the cap.
  const floor = Math.round(minimumWage * dailyHours * 0.8);
  const capped = Math.floor(Math.min(averageDailyWage, BENEFIT_WAGE_CAP) * 0.6);
  let rule = averageDailyWage > BENEFIT_WAGE_CAP ? 'cap' : 'rate';
  let dailyBenefit = capped;
  if (capped < floor) {
    dailyBenefit = floor;
    rule = 'floor';
  }
  const benefitDays = days[olderOrDisabled ? 1 : 0];
  return {
    error: null,
    periodStart: toYmd(start),
    periodEnd: toYmd(last),
    periodDays,
    averageDailyWage,
    minimumWage,
    dailyBenefit,
    rule,
    benefitDays,
    total: dailyBenefit * benefitDays,
    monthly: dailyBenefit * 30,
  };
}

// Labor Standards Act Articles 18(3) and 55: paid weekly holiday from 15 contractual
// hours a week, worth weekly hours / 40 x 8 hours. Contractual hours stop at 40 a week.
function weeklyHolidayPay({ hourly, daysPerWeek, hoursPerDay }) {
  if (!Number.isFinite(hourly) || hourly <= 0) return { error: 'invalid_wage' };
  if (!Number.isInteger(daysPerWeek) || daysPerWeek < 1 || daysPerWeek > 7) return { error: 'invalid_days' };
  if (!Number.isFinite(hoursPerDay) || hoursPerDay <= 0 || hoursPerDay > 24) return { error: 'invalid_hours' };
  const weeklyHours = Math.round(daysPerWeek * hoursPerDay * 100) / 100;
  if (weeklyHours > 40) return { error: 'over_40' };
  const eligible = weeklyHours >= 15;
  const holidayHours = eligible ? (weeklyHours / 40) * 8 : 0;
  const weekly = Math.round(hourly * holidayHours);
  return {
    error: null,
    weeklyHours,
    eligible,
    holidayHours,
    weeklyHolidayPay: weekly,
    monthlyHolidayPay: Math.round(weekly * WEEKS_PER_MONTH),
    monthlyPay: convertWage({ mode: 'hourlyToMonthly', amount: hourly, weeklyHours, includeHoliday: true }).monthly,
  };
}

// Employment Insurance Act Enforcement Decree Article 95 (standard), 95-3(1) (both parents
// within 18 months of birth, "6+6") and 95-3(3) (single parent). Monthly amounts in won.
const LEAVE_FLOOR = 700000;
function leaveCap(type, month) {
  if (month >= 7) return 1600000;
  if (type === 'both') return [2500000, 2500000, 3000000, 3500000, 4000000, 4500000][month - 1];
  if (month <= 3) return type === 'single' ? 3000000 : 2500000;
  return 2000000;
}

function parentalLeavePay({ monthlyWage, months, type }) {
  if (!Number.isFinite(monthlyWage) || monthlyWage <= 0) return { error: 'invalid_wage' };
  if (!Number.isInteger(months) || months < 1 || months > 18) return { error: 'invalid_months' };
  if (!['standard', 'both', 'single'].includes(type)) return { error: 'invalid_type' };
  const monthly = [];
  for (let month = 1; month <= months; month += 1) {
    const base = month >= 7 ? Math.round(monthlyWage * 0.8) : monthlyWage;
    monthly.push(Math.max(LEAVE_FLOOR, Math.min(base, leaveCap(type, month))));
  }
  const segments = [];
  monthly.forEach((amount, i) => {
    const last = segments[segments.length - 1];
    if (last && last.amount === amount) last.to = i + 1;
    else segments.push({ from: i + 1, to: i + 1, amount });
  });
  return { error: null, monthly, segments, total: monthly.reduce((sum, amount) => sum + amount, 0) };
}

const api = { monthlyPayment, loanSchedule, severancePeriod, severancePay, convertWage, unemploymentBenefit, weeklyHolidayPay, parentalLeavePay };
if (typeof module !== 'undefined') module.exports = api;
if (typeof window !== 'undefined') window.ToolLogic = Object.assign(window.ToolLogic || {}, api);
