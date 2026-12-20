const TOOL_FORMS = {
  'loan-calculator': {
    inputs: [
      { id: 'principal', labelKey: 'principalLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon', value: '100,000,000', example: true },
      { id: 'rate', labelKey: 'rateLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitPercent', value: '4.5', example: true },
      { id: 'months', labelKey: 'monthsLabel', type: 'text', inputmode: 'numeric', unitKey: 'unitMonths', value: '360', example: true },
      {
        id: 'method',
        labelKey: 'methodLabel',
        type: 'select',
        options: [
          { value: 'equalPayment', labelKey: 'methodEqualPayment' },
          { value: 'equalPrincipal', labelKey: 'methodEqualPrincipal' },
          { value: 'bullet', labelKey: 'methodBullet' },
        ],
      },
    ],
    outputs: [
      { id: 'payment', labelKey: 'paymentLabel', primary: true },
      { id: 'lastPayment', labelKey: 'lastPaymentLabel' },
      { id: 'totalInterest', labelKey: 'totalInterestLabel' },
      { id: 'totalPayment', labelKey: 'totalPaymentLabel' },
    ],
    errorKeys: ['errorInvalid'],
    schedule: true,
  },
  'date-diff': {
    inputs: [
      { id: 'start', labelKey: 'startLabel', type: 'date', value: '2026-01-01', example: true },
      { id: 'end', labelKey: 'endLabel', type: 'date', value: '2026-12-25', example: true },
    ],
    outputs: [
      { id: 'days', labelKey: 'daysLabel', primary: true },
      { id: 'weeks', labelKey: 'weeksLabel' },
      { id: 'remainder', labelKey: 'remainderLabel' },
    ],
    errorKeys: ['errorEndBeforeStart', 'errorInvalidDate'],
  },
  'date-add': {
    inputs: [
      { id: 'start', labelKey: 'startLabel', type: 'date' },
      { id: 'days', labelKey: 'daysLabel', type: 'text', inputmode: 'numeric', unitKey: 'unitDays', value: '100', example: true },
      { id: 'includeStart', labelKey: 'includeStartLabel', type: 'checkbox' },
    ],
    outputs: [
      { id: 'resultDate', labelKey: 'resultDateLabel', primary: true },
      { id: 'weekday', labelKey: 'weekdayLabel' },
    ],
    errorKeys: ['errorInvalidDate', 'errorInvalidDays'],
    presets: [100, 1000, -100, -1000],
    milestones: true,
  },
  bmi: {
    inputs: [
      { id: 'height', labelKey: 'heightLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitCm', value: '170', example: true },
      { id: 'weight', labelKey: 'weightLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitKg', value: '65', example: true },
    ],
    outputs: [
      { id: 'bmi', labelKey: 'resultLabel', primary: true },
      { id: 'category', labelKey: 'categoryLabel' },
    ],
    errorKeys: ['errorInvalid'],
  },
  severance: {
    inputs: [
      { id: 'hireDate', labelKey: 'hireDateLabel', type: 'date', value: '2023-03-02', example: true },
      { id: 'leaveDate', labelKey: 'leaveDateLabel', type: 'date', value: '2026-03-01', example: true },
      { id: 'wages', labelKey: 'wagesLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon', value: '9,000,000', example: true },
      { id: 'annualBonus', labelKey: 'annualBonusLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon' },
      { id: 'annualLeavePay', labelKey: 'annualLeavePayLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon' },
    ],
    outputs: [
      { id: 'severance', labelKey: 'resultLabel', primary: true },
      { id: 'dailyWage', labelKey: 'dailyWageLabel' },
      { id: 'daysWorked', labelKey: 'daysWorkedResultLabel' },
      { id: 'period', labelKey: 'periodLabel' },
    ],
    errorKeys: ['errorInvalid', 'errorDateOrder', 'noticeUnderOneYear'],
    refTables: ['severance-table'],
  },
  'char-count': {
    inputs: [{ id: 'text', labelKey: 'inputLabel', type: 'textarea' }],
    outputs: [
      { id: 'chars', labelKey: 'charsLabel', primary: true },
      { id: 'charsNoSpaces', labelKey: 'charsNoSpacesLabel' },
      { id: 'words', labelKey: 'wordsLabel' },
      { id: 'lines', labelKey: 'linesLabel' },
      { id: 'bytesKr', labelKey: 'bytesKrLabel' },
      { id: 'bytesUtf8', labelKey: 'bytesUtf8Label' },
    ],
    errorKeys: [],
  },
  'case-convert': {
    inputs: [
      { id: 'text', labelKey: 'inputLabel', type: 'textarea' },
      {
        id: 'mode',
        labelKey: 'modeLabel',
        type: 'select',
        options: [
          { value: 'upper', labelKey: 'modeUpper' },
          { value: 'lower', labelKey: 'modeLower' },
          { value: 'title', labelKey: 'modeTitle' },
          { value: 'sentence', labelKey: 'modeSentence' },
        ],
      },
    ],
    outputs: [{ id: 'output', labelKey: 'outputLabel', primary: true, copy: true }],
    errorKeys: [],
  },
  'line-cleanup': {
    inputs: [
      { id: 'text', labelKey: 'inputLabel', type: 'textarea' },
      { id: 'joinLines', labelKey: 'joinLinesLabel', type: 'checkbox' },
    ],
    outputs: [{ id: 'output', labelKey: 'outputLabel', primary: true, copy: true }],
    errorKeys: [],
  },
  'dedupe-lines': {
    inputs: [
      { id: 'text', labelKey: 'inputLabel', type: 'textarea' },
      { id: 'ignoreCase', labelKey: 'ignoreCaseLabel', type: 'checkbox' },
    ],
    outputs: [
      { id: 'output', labelKey: 'outputLabel', primary: true, copy: true },
      { id: 'removed', labelKey: 'removedLabel' },
    ],
    errorKeys: [],
  },
  'ladder-game': {
    inputs: [
      { id: 'names', labelKey: 'namesLabel', type: 'textarea', rows: 5, value: '철수\n영희\n민수\n지영', valueKey: 'namesExample', example: true },
      { id: 'prizes', labelKey: 'prizesLabel', type: 'textarea', rows: 5, value: '커피 쏘기\n통과\n통과\n청소 당번', valueKey: 'prizesExample', example: true },
    ],
    actions: [
      { id: 'reveal-all', labelKey: 'revealAllLabel', primary: true },
      { id: 'reshuffle', labelKey: 'reshuffleLabel' },
    ],
    outputs: [
      { id: 'picked', labelKey: 'pickedLabel', primary: true },
      { id: 'all', labelKey: 'allLabel', copy: true },
    ],
    widget: true,
    errorKeys: ['errorPlayers', 'errorCount'],
  },
  roulette: {
    inputs: [
      { id: 'items', labelKey: 'itemsLabel', type: 'textarea', rows: 6, valueKey: 'itemsExample', example: true },
      { id: 'count', labelKey: 'countLabel', type: 'text', inputmode: 'numeric', unitKey: 'unitCount', value: '1' },
    ],
    actions: [{ id: 'spin', labelKey: 'spinLabel', primary: true }],
    outputs: [
      { id: 'winner', labelKey: 'winnerLabel', primary: true },
      { id: 'picks', labelKey: 'picksLabel', copy: true },
    ],
    widget: true,
    errorKeys: ['errorItems', 'errorCount'],
  },
  'special-characters': {
    inputs: [],
    charGrid: true,
    actions: [{ id: 'clear', labelKey: 'clearLabel' }],
    outputs: [{ id: 'collected', labelKey: 'collectedLabel', primary: true, copy: true }],
    errorKeys: [],
  },
  'keyboard-convert': {
    inputs: [
      { id: 'text', labelKey: 'inputLabel', type: 'textarea', valueKey: 'inputExample', example: true },
      {
        id: 'mode',
        labelKey: 'modeLabel',
        type: 'select',
        options: [
          { value: 'auto', labelKey: 'modeAuto' },
          { value: 'toKo', labelKey: 'modeToKo' },
          { value: 'toEn', labelKey: 'modeToEn' },
        ],
      },
    ],
    outputs: [
      { id: 'output', labelKey: 'outputLabel', primary: true, copy: true },
      { id: 'direction', labelKey: 'directionLabel' },
    ],
    errorKeys: [],
  },
  'qr-code': {
    inputs: [
      { id: 'text', labelKey: 'inputLabel', type: 'textarea', rows: 3, value: 'https://moatool.com', example: true },
      {
        id: 'size',
        labelKey: 'sizeLabel',
        type: 'select',
        value: '512',
        options: [
          { value: '256', labelKey: 'sizeSmall' },
          { value: '512', labelKey: 'sizeMedium' },
          { value: '1024', labelKey: 'sizeLarge' },
        ],
      },
    ],
    actions: [{ id: 'download', labelKey: 'downloadLabel', primary: true }],
    outputs: [
      { id: 'info', labelKey: 'infoLabel', primary: true },
      { id: 'bytes', labelKey: 'bytesLabel' },
    ],
    widget: true,
    errorKeys: ['errorEmpty', 'errorTooLong'],
  },
  'image-compress': {
    inputs: [
      { id: 'file', labelKey: 'fileLabel', type: 'file', accept: 'image/*' },
      {
        id: 'maxSide',
        labelKey: 'maxSideLabel',
        type: 'select',
        value: '1920',
        options: [
          { value: '0', labelKey: 'maxSideOriginal' },
          { value: '2560', labelKey: 'maxSide2560' },
          { value: '1920', labelKey: 'maxSide1920' },
          { value: '1280', labelKey: 'maxSide1280' },
          { value: '800', labelKey: 'maxSide800' },
        ],
      },
      {
        id: 'quality',
        labelKey: 'qualityLabel',
        type: 'select',
        value: '0.8',
        options: [
          { value: '0.9', labelKey: 'quality90' },
          { value: '0.8', labelKey: 'quality80' },
          { value: '0.7', labelKey: 'quality70' },
          { value: '0.6', labelKey: 'quality60' },
          { value: '0.5', labelKey: 'quality50' },
        ],
      },
      {
        id: 'format',
        labelKey: 'formatLabel',
        type: 'select',
        options: [
          { value: 'image/jpeg', labelKey: 'formatJpeg' },
          { value: 'image/webp', labelKey: 'formatWebp' },
        ],
      },
    ],
    actions: [{ id: 'download', labelKey: 'downloadLabel', primary: true }],
    outputs: [
      { id: 'newSize', labelKey: 'newSizeLabel', primary: true },
      { id: 'oldSize', labelKey: 'oldSizeLabel' },
      { id: 'saved', labelKey: 'savedLabel' },
      { id: 'dimensions', labelKey: 'dimensionsLabel' },
    ],
    widget: true,
    errorKeys: ['errorNotImage', 'errorFailed'],
  },
  'take-home-pay': {
    deductionBars: true,
    inputs: [
      { id: 'annualSalary', labelKey: 'annualSalaryLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon', value: '40,000,000', example: true },
      { id: 'nonTaxable', labelKey: 'nonTaxableLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon', value: '200,000' },
      { id: 'family', labelKey: 'familyLabel', type: 'text', inputmode: 'numeric', unitKey: 'unitPeople', value: '1' },
      { id: 'children', labelKey: 'childrenLabel', type: 'text', inputmode: 'numeric', unitKey: 'unitPeople', value: '0' },
    ],
    outputs: [
      { id: 'monthlyNet', labelKey: 'monthlyNetLabel', primary: true },
      { id: 'annualNet', labelKey: 'annualNetLabel' },
      { id: 'totalDeduction', labelKey: 'totalDeductionLabel' },
      { id: 'pension', labelKey: 'pensionLabel' },
      { id: 'health', labelKey: 'healthLabel' },
      { id: 'longTermCare', labelKey: 'longTermCareLabel' },
      { id: 'employment', labelKey: 'employmentLabel' },
      { id: 'incomeTax', labelKey: 'incomeTaxLabel' },
      { id: 'localTax', labelKey: 'localTaxLabel' },
    ],
    errorKeys: ['errorInvalidSalary', 'errorInvalidNonTaxable', 'errorInvalidFamily', 'errorInvalidChildren'],
    salaryTable: true,
  },
  'annual-leave': {
    inputs: [
      { id: 'hireDate', labelKey: 'hireDateLabel', type: 'date', value: '2024-03-04', example: true },
      { id: 'on', labelKey: 'onLabel', type: 'date', noShare: true },
      { id: 'monthlyWage', labelKey: 'monthlyWageLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon' },
      { id: 'unusedDays', labelKey: 'unusedDaysLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitDays' },
    ],
    outputs: [
      { id: 'leaveNow', labelKey: 'leaveNowLabel', primary: true },
      { id: 'yearsCompleted', labelKey: 'yearsCompletedLabel' },
      { id: 'totalAccrued', labelKey: 'totalAccruedLabel' },
      { id: 'nextGrant', labelKey: 'nextGrantLabel' },
      { id: 'leavePay', labelKey: 'leavePayLabel' },
    ],
    errorKeys: ['errorInvalidDate', 'errorHireAfterBase', 'errorInvalidWage', 'errorInvalidDays'],
  },
  'unemployment-benefit': {
    inputs: [
      { id: 'lastWorkDay', labelKey: 'lastWorkDayLabel', type: 'date', value: '2026-10-30', example: true },
      { id: 'wages', labelKey: 'wagesLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon', value: '9,000,000', example: true },
      { id: 'dailyHours', labelKey: 'dailyHoursLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitHours', value: '8' },
      {
        id: 'insuredBand',
        value: '1to3',
        labelKey: 'insuredBandLabel',
        type: 'select',
        options: [
          { value: 'under1', labelKey: 'bandUnder1' },
          { value: '1to3', labelKey: 'band1to3' },
          { value: '3to5', labelKey: 'band3to5' },
          { value: '5to10', labelKey: 'band5to10' },
          { value: '10plus', labelKey: 'band10plus' },
        ],
      },
      { id: 'olderOrDisabled', labelKey: 'olderOrDisabledLabel', type: 'checkbox' },
    ],
    outputs: [
      { id: 'dailyBenefit', labelKey: 'dailyBenefitLabel', primary: true },
      { id: 'benefitDays', labelKey: 'benefitDaysLabel' },
      { id: 'total', labelKey: 'totalLabel' },
      { id: 'monthly', labelKey: 'monthlyLabel' },
      { id: 'basis', labelKey: 'basisLabel' },
    ],
    errorKeys: ['errorInvalidDate', 'errorUnsupportedYear', 'errorInvalidWages', 'errorInvalidHours'],
    refTables: ['benefit-days-table', 'benefit-floor-table'],
  },
  'hourly-wage': {
    inputs: [
      {
        id: 'mode',
        labelKey: 'modeLabel',
        type: 'select',
        options: [
          { value: 'hourlyToMonthly', labelKey: 'modeHourlyToMonthly' },
          { value: 'monthlyToHourly', labelKey: 'modeMonthlyToHourly' },
        ],
      },
      { id: 'amount', labelKey: 'amountLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon', value: '10,320', example: true },
      { id: 'weeklyHours', labelKey: 'weeklyHoursLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitHours', value: '40', example: true },
      { id: 'includeHoliday', labelKey: 'includeHolidayLabel', type: 'checkbox', checked: true },
    ],
    outputs: [
      { id: 'result', labelKey: 'resultLabel', primary: true },
      { id: 'weeklyHolidayPay', labelKey: 'weeklyHolidayPayLabel' },
      { id: 'monthlyHours', labelKey: 'monthlyHoursLabel' },
      { id: 'annual', labelKey: 'annualLabel' },
    ],
    errorKeys: ['errorInvalidAmount', 'errorInvalidHours'],
  },
  'korean-age': {
    inputs: [
      { id: 'birth', labelKey: 'birthLabel', type: 'date', value: '2000-05-10', example: true },
      { id: 'on', labelKey: 'onLabel', type: 'date', noShare: true },
    ],
    outputs: [
      { id: 'manAge', labelKey: 'manAgeLabel', primary: true },
      { id: 'yearAge', labelKey: 'yearAgeLabel' },
      { id: 'countingAge', labelKey: 'countingAgeLabel' },
      { id: 'daysToBirthday', labelKey: 'daysToBirthdayLabel' },
    ],
    errorKeys: ['errorInvalidDate', 'errorBirthAfterBase'],
    refTables: ['age-table'],
  },
  'discharge-date': {
    inputs: [
      { id: 'enlist', labelKey: 'enlistLabel', type: 'date', value: '2026-01-15', example: true },
      {
        id: 'branch',
        labelKey: 'branchLabel',
        type: 'select',
        options: [
          { value: 'army', labelKey: 'branchArmy' },
          { value: 'marine', labelKey: 'branchMarine' },
          { value: 'navy', labelKey: 'branchNavy' },
          { value: 'airforce', labelKey: 'branchAirforce' },
          { value: 'social', labelKey: 'branchSocial' },
        ],
      },
      { id: 'on', labelKey: 'onLabel', type: 'date', noShare: true },
    ],
    outputs: [
      { id: 'discharge', labelKey: 'dischargeLabel', primary: true },
      { id: 'remaining', labelKey: 'remainingLabel' },
      { id: 'served', labelKey: 'servedLabel' },
      { id: 'percent', labelKey: 'percentLabel' },
    ],
    errorKeys: ['errorInvalidDate'],
    refTables: ['discharge-table'],
  },
  pyeong: {
    inputs: [
      {
        id: 'mode',
        labelKey: 'modeLabel',
        type: 'select',
        options: [
          { value: 'pyeongToSqm', labelKey: 'modePyeongToSqm' },
          { value: 'sqmToPyeong', labelKey: 'modeSqmToPyeong' },
        ],
      },
      { id: 'value', labelKey: 'valueLabel', type: 'text', inputmode: 'decimal', value: '33', example: true },
    ],
    outputs: [{ id: 'result', labelKey: 'resultLabel', primary: true }],
    errorKeys: ['errorInvalid'],
  },
  percent: {
    inputs: [
      {
        id: 'mode',
        labelKey: 'modeLabel',
        type: 'select',
        options: [
          { value: 'percentOf', labelKey: 'modePercentOf' },
          { value: 'whatPercent', labelKey: 'modeWhatPercent' },
          { value: 'change', labelKey: 'modeChange' },
          { value: 'applyChange', labelKey: 'modeApplyChange' },
        ],
      },
      { id: 'a', labelKey: 'aLabel', type: 'text', inputmode: 'decimal', value: '200', example: true },
      { id: 'b', labelKey: 'bLabel', type: 'text', inputmode: 'decimal', value: '15', example: true },
    ],
    outputs: [{ id: 'result', labelKey: 'resultLabel', primary: true }],
    errorKeys: ['errorInvalid', 'errorDivideByZero'],
  },
  'time-calculator': {
    inputs: [
      {
        id: 'mode',
        labelKey: 'modeLabel',
        type: 'select',
        options: [
          { value: 'toDays', labelKey: 'modeToDays' },
          { value: 'sum', labelKey: 'modeSum' },
          { value: 'work', labelKey: 'modeWork' },
        ],
      },
      { id: 'hours', labelKey: 'hoursLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitHours', value: '1000', example: true },
      { id: 'durations', labelKey: 'durationsLabel', type: 'textarea', rows: 6, valueKey: 'durationsExample', example: true },
      { id: 'start', labelKey: 'startLabel', type: 'text', value: '09:00', example: true },
      { id: 'end', labelKey: 'endLabel', type: 'text', value: '18:30', example: true },
      { id: 'breakMinutes', labelKey: 'breakLabel', type: 'text', inputmode: 'numeric', unitKey: 'unitMinutes', value: '60', example: true },
    ],
    outputs: [
      { id: 'result', labelKey: 'resultLabel', primary: true },
      { id: 'decimal', labelKey: 'decimalLabel' },
      { id: 'extra', labelKey: 'extraLabel' },
    ],
    errorKeys: ['errorInvalidHours', 'errorInvalidLine', 'errorEmpty', 'errorInvalidTime', 'errorInvalidBreak', 'errorBreakTooLong', 'errorSameTime'],
    refTables: ['time-table'],
  },
  'weekly-holiday-pay': {
    inputs: [
      { id: 'hourly', labelKey: 'hourlyLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon', value: '10,320', example: true },
      { id: 'daysPerWeek', labelKey: 'daysPerWeekLabel', type: 'text', inputmode: 'numeric', unitKey: 'unitDays', value: '5', example: true },
      { id: 'hoursPerDay', labelKey: 'hoursPerDayLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitHours', value: '4', example: true },
    ],
    outputs: [
      { id: 'weeklyHolidayPay', labelKey: 'weeklyHolidayPayLabel', primary: true },
      { id: 'holidayHours', labelKey: 'holidayHoursLabel' },
      { id: 'monthlyHolidayPay', labelKey: 'monthlyHolidayPayLabel' },
      { id: 'monthlyPay', labelKey: 'monthlyPayLabel' },
    ],
    errorKeys: ['errorInvalidWage', 'errorInvalidDays', 'errorInvalidHours', 'errorOver40', 'noticeUnder15'],
    refTables: ['holiday-pay-table'],
  },
  'parental-leave-pay': {
    inputs: [
      { id: 'monthlyWage', labelKey: 'monthlyWageLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon', value: '3,000,000', example: true },
      { id: 'months', labelKey: 'monthsLabel', type: 'text', inputmode: 'numeric', unitKey: 'unitMonths', value: '12', example: true },
      {
        id: 'type',
        labelKey: 'typeLabel',
        type: 'select',
        options: [
          { value: 'standard', labelKey: 'typeStandard' },
          { value: 'both', labelKey: 'typeBoth' },
          { value: 'single', labelKey: 'typeSingle' },
        ],
      },
    ],
    outputs: [
      { id: 'total', labelKey: 'totalLabel', primary: true },
      { id: 'breakdown', labelKey: 'breakdownLabel' },
      { id: 'average', labelKey: 'averageLabel' },
    ],
    errorKeys: ['errorInvalidWage', 'errorInvalidMonths', 'noticeOver12', 'noticeBothOver6'],
    refTables: ['leave-table'],
  },
  'brokerage-fee': {
    inputs: [
      {
        id: 'deal',
        labelKey: 'dealLabel',
        type: 'select',
        options: [
          { value: 'sale', labelKey: 'dealSale' },
          { value: 'lease', labelKey: 'dealLease' },
          { value: 'monthly', labelKey: 'dealMonthly' },
        ],
      },
      {
        id: 'property',
        labelKey: 'propertyLabel',
        type: 'select',
        options: [
          { value: 'house', labelKey: 'propertyHouse' },
          { value: 'officetel', labelKey: 'propertyOfficetel' },
          { value: 'other', labelKey: 'propertyOther' },
        ],
      },
      { id: 'amount', labelKey: 'amountLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon', value: '500,000,000', example: true },
      { id: 'rent', labelKey: 'rentLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon' },
    ],
    outputs: [
      { id: 'fee', labelKey: 'feeLabel', primary: true },
      { id: 'rate', labelKey: 'rateLabel' },
      { id: 'base', labelKey: 'baseLabel' },
      { id: 'feeWithVat', labelKey: 'feeWithVatLabel' },
    ],
    errorKeys: ['errorInvalidAmount', 'errorInvalidRent'],
    refTables: ['brokerage-table'],
  },
  'car-tax': {
    inputs: [
      {
        id: 'fuel',
        labelKey: 'fuelLabel',
        type: 'select',
        options: [
          { value: 'engine', labelKey: 'fuelEngine' },
          { value: 'electric', labelKey: 'fuelElectric' },
        ],
      },
      { id: 'cc', labelKey: 'ccLabel', type: 'text', inputmode: 'numeric', unitKey: 'unitCc', value: '1,998', example: true },
      { id: 'registered', labelKey: 'registeredLabel', type: 'date', value: '2022-03-10', example: true },
      {
        id: 'year',
        labelKey: 'yearLabel',
        type: 'select',
        options: [
          { value: '2027', labelKey: 'year2027' },
          { value: '2026', labelKey: 'year2026' },
        ],
      },
    ],
    outputs: [
      { id: 'annualTotal', labelKey: 'annualTotalLabel', primary: true },
      { id: 'firstHalf', labelKey: 'firstHalfLabel' },
      { id: 'secondHalf', labelKey: 'secondHalfLabel' },
      { id: 'prepay', labelKey: 'prepayLabel' },
      { id: 'age', labelKey: 'ageLabel' },
      { id: 'breakdown', labelKey: 'breakdownLabel' },
    ],
    errorKeys: ['errorInvalidCc', 'errorInvalidDate'],
    refTables: ['car-tax-table'],
  },
  'military-savings': {
    inputs: [
      { id: 'monthly', labelKey: 'monthlyLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitWon', value: '550,000', example: true },
      { id: 'months', labelKey: 'monthsLabel', type: 'text', inputmode: 'numeric', unitKey: 'unitMonths', value: '18', example: true },
      { id: 'rate', labelKey: 'rateLabel', type: 'text', inputmode: 'decimal', unitKey: 'unitPercent', value: '5', example: true },
    ],
    outputs: [
      { id: 'total', labelKey: 'totalLabel', primary: true },
      { id: 'principal', labelKey: 'principalLabel' },
      { id: 'interest', labelKey: 'interestLabel' },
      { id: 'matching', labelKey: 'matchingLabel' },
    ],
    errorKeys: ['errorInvalidAmount', 'errorOverLimit', 'errorInvalidMonths', 'errorInvalidRate'],
    refTables: ['savings-table'],
  },
};

const CALC_SLUGS = [
  'take-home-pay',
  'loan-calculator',
  'severance',
  'unemployment-benefit',
  'annual-leave',
  'hourly-wage',
  'weekly-holiday-pay',
  'parental-leave-pay',
  'brokerage-fee',
  'car-tax',
  'date-diff',
  'date-add',
  'korean-age',
  'discharge-date',
  'military-savings',
  'bmi',
  'pyeong',
  'percent',
  'time-calculator',
];
const TEXT_SLUGS = ['char-count', 'case-convert', 'line-cleanup', 'dedupe-lines', 'special-characters', 'keyboard-convert'];
const HANDY_SLUGS = ['ladder-game', 'roulette', 'qr-code', 'image-compress'];

// Home page groups (filter buttons) and the "popular" row, from search data.
const HOME_GROUPS = [
  ['money', 'groupMoney', 'briefcase', ['take-home-pay', 'hourly-wage', 'weekly-holiday-pay', 'severance', 'unemployment-benefit', 'annual-leave', 'parental-leave-pay']],
  ['date', 'groupDate', 'calendar', ['date-add', 'date-diff', 'time-calculator', 'korean-age', 'discharge-date', 'military-savings']],
  ['life', 'groupLife', 'building-community', ['loan-calculator', 'brokerage-fee', 'car-tax', 'pyeong', 'percent', 'bmi']],
  ['handy', 'groupHandy', 'tool', ['ladder-game', 'roulette', 'qr-code', 'image-compress']],
  ['text', 'groupText', 'typography', ['char-count', 'special-characters', 'keyboard-convert', 'case-convert', 'dedupe-lines', 'line-cleanup']],
];
const POPULAR = ['date-add', 'take-home-pay', 'discharge-date', 'korean-age', 'date-diff', 'hourly-wage', 'car-tax', 'char-count'];

module.exports = { TOOL_FORMS, CALC_SLUGS, TEXT_SLUGS, HANDY_SLUGS, HOME_GROUPS, POPULAR };

// Two or three tools a visitor is likely to need next, shown under each tool.
const RELATED_TOOLS = {
  'loan-calculator': ['brokerage-fee', 'percent', 'severance'],
  severance: ['unemployment-benefit', 'annual-leave', 'hourly-wage'],
  'annual-leave': ['severance', 'take-home-pay', 'hourly-wage'],
  'unemployment-benefit': ['severance', 'take-home-pay', 'hourly-wage'],
  'hourly-wage': ['weekly-holiday-pay', 'take-home-pay', 'severance'],
  'take-home-pay': ['hourly-wage', 'annual-leave', 'severance'],
  'date-diff': ['date-add', 'time-calculator', 'korean-age'],
  'time-calculator': ['date-add', 'weekly-holiday-pay', 'hourly-wage'],
  'date-add': ['date-diff', 'discharge-date', 'korean-age'],
  'korean-age': ['date-diff', 'date-add', 'bmi'],
  'discharge-date': ['military-savings', 'date-add', 'date-diff'],
  bmi: ['korean-age', 'percent'],
  pyeong: ['brokerage-fee', 'percent', 'loan-calculator'],
  percent: ['loan-calculator', 'hourly-wage', 'pyeong'],
  'weekly-holiday-pay': ['hourly-wage', 'take-home-pay', 'annual-leave'],
  'parental-leave-pay': ['take-home-pay', 'unemployment-benefit', 'date-add'],
  'brokerage-fee': ['loan-calculator', 'pyeong', 'percent'],
  'car-tax': ['loan-calculator', 'percent', 'date-diff'],
  'military-savings': ['discharge-date', 'date-diff', 'loan-calculator'],
  'char-count': ['line-cleanup', 'dedupe-lines', 'case-convert'],
  'case-convert': ['char-count', 'line-cleanup', 'dedupe-lines'],
  'line-cleanup': ['dedupe-lines', 'char-count', 'case-convert'],
  'dedupe-lines': ['line-cleanup', 'char-count', 'case-convert'],
  'ladder-game': ['roulette', 'qr-code', 'date-add'],
  roulette: ['ladder-game', 'percent', 'date-add'],
  'special-characters': ['char-count', 'keyboard-convert', 'case-convert'],
  'keyboard-convert': ['special-characters', 'char-count', 'case-convert'],
  'qr-code': ['image-compress', 'char-count', 'ladder-game'],
  'image-compress': ['qr-code', 'pyeong', 'char-count'],
};

module.exports.RELATED_TOOLS = RELATED_TOOLS;
