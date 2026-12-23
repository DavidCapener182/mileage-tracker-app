const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const vm = require("node:vm")
const ts = require("typescript")

// Exercise the same pure functions as the app without a DOM, a live account or a Next.js server.
function load(name) {
  const source = fs.readFileSync(path.join(__dirname, "..", "lib", "mileage", name + ".ts"), "utf8")
  const context = {
    exports: {},
    require(id) {
      if (id === "./claim-rate") return load("claim-rate")
      throw new Error("Unexpected test dependency " + id)
    },
  }
  vm.runInNewContext(
    ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText,
    context,
  )
  return context.exports
}

const dates = load("date-ranges")
const log = load("trip-log")
const journey = load("journey")
const { calculateKpis } = load("calculations")
const defaults = { date: "2027-01-31", claimRate: "0.14", chargeRate: "0.25", status: "draft" }
const routes = [
  { from: "Office", to: "Home", distance: "36.5" },
  { from: "Office", to: "Client", distance: "10.3" },
]
const trip = journey.createJourney(
  {
    startPoint: "Home",
    startPostcode: "L1 1AA",
    finishPoint: "Office",
    finishPostcode: "BL1 1AA",
  },
  defaults,
)
const rows = [
  {
    ...trip,
    id: "a",
    date: "2027-01-23",
    clientsVisited: "Foot Asylum",
    totalMiles: "50",
    totalClaim: "7",
    totalCharge: "12.50",
  },
  {
    ...trip,
    id: "b",
    date: "2027-01-25",
    stop1: "The Fragrance Shop",
    stop1Postcode: "",
    description: "Audit",
    status: "paid",
    totalMiles: "75",
    totalClaim: "15",
    totalCharge: "18.75",
  },
  {
    ...trip,
    id: "c",
    date: "2027-01-24",
    comments: "TFS visit",
    stop1: "Client",
    stop1Postcode: "WA1 1AA",
    status: "submitted",
    totalMiles: "45.2",
    totalClaim: "25",
    totalCharge: "11.30",
  },
]
const ids = (entries) => Array.from(entries, (entry) => entry.id)

test("the existing inclusive 21st boundaries and the workbook label are preserved", () => {
  const month = "2027-01"
  assert.equal(dates.getClaimMonthRangeLabel(month, " - "), "21 Dec 2026 - 21 Jan 2027")
  for (const day of ["2026-12-21", "2027-01-01", "2027-01-21"])
    assert.equal(dates.isDateInClaimMonth(day, month), true)
  for (const day of ["2026-12-20", "2027-01-22", ""]) assert.equal(dates.isDateInClaimMonth(day, month), false)
  assert.equal(dates.getClaimMonthKeyForDate("2027-01-21"), month)
  assert.equal(dates.getClaimMonthKeyForDate("2027-01-22"), "2027-02")
})

test("month-end trips never skip a shorter claim month", () => {
  for (const [date, month] of [
    ["2026-12-31", "2027-01"],
    ["2027-01-31", "2027-02"],
    ["2028-01-30", "2028-02"],
    ["2028-02-29", "2028-03"],
    ["2027-03-31", "2027-04"],
    ["2027-10-31", "2027-11"],
  ]) {
    assert.equal(dates.getClaimMonthKeyForDate(date), month)
    assert.equal(dates.isDateInClaimMonth(date, month), true)
  }
  assert.equal(dates.shiftMonth("2027-01", -1), "2026-12")
  assert.equal(dates.shiftMonth("2026-12", 1), "2027-01")
})

test("search matches clients, notes, dates, stops and postcodes with or without spaces", () => {
  for (const [search, expected] of [
    ["  foot   ASYLUM ", ["a"]],
    ["the fragrance audit", ["b"]],
    ["tfs visit", ["c"]],
    ["WA11aa", ["c"]],
    ["WA1 1AA", ["c"]],
    ["2027-01-23", ["a"]],
    ["unknown", []],
  ]) {
    const { visible, exportEntries } = log.getTripLog(rows, { ...log.DEFAULT_FILTERS, search })
    assert.deepEqual(ids(visible), expected)
    assert.deepEqual(ids(exportEntries), ["a", "b", "c"])
  }
})

test("visit and missing-postcode filters narrow the list while only status narrows the workbook", () => {
  const view = (filters) => log.getTripLog(rows, { ...log.DEFAULT_FILTERS, ...filters })
  assert.deepEqual(ids(view({ visit: "footasylum" }).visible), ["a"])
  assert.deepEqual(ids(view({ visit: "tfs" }).visible), ["b", "c"])
  assert.deepEqual(ids(view({ missingPostcode: true }).visible), ["b"])
  assert.equal(log.hasMissingPostcode(rows[0]), false, "unused stop slots do not need postcodes")
  assert.equal(log.hasMissingPostcode({ ...rows[0], finishPostcode: " " }), true)
  const result = view({ visit: "footasylum", missingPostcode: true, search: "missing", status: "paid" })
  assert.equal(result.visible.length, 0)
  assert.deepEqual(ids(result.exportEntries), ["b"])
  assert.equal(log.entryMatchesVisitFilter({ ...trip, comments: "notfs" }, "tfs"), false)
})

test("workbook tabs keep their names, order and matching trips even when the list is filtered", () => {
  const { exportEntries } = log.getTripLog(rows, {
    ...log.DEFAULT_FILTERS,
    visit: "footasylum",
    search: "audit",
    missingPostcode: true,
  })
  const tabs = Array.from(log.VISIT_FILTER_OPTIONS, ({ label, value }) => [
    label,
    ids(exportEntries.filter((row) => log.entryMatchesVisitFilter(row, value))),
  ])
  assert.deepEqual(tabs, [
    ["All visits", ["a", "b", "c"]],
    ["Footasylum", ["a"]],
    ["TFS", ["b", "c"]],
  ])
})

test("sorting is numeric and never reorders the underlying rows or workbook", () => {
  for (const [order, result] of [
    ["newest", ["b", "c", "a"]],
    ["oldest", ["a", "c", "b"]],
    ["claim", ["c", "b", "a"]],
    ["miles", ["b", "a", "c"]],
  ]) {
    const { visible, exportEntries } = log.getTripLog(rows, { ...log.DEFAULT_FILTERS, order })
    assert.deepEqual(ids(visible), result)
    assert.deepEqual(ids(exportEntries), ["a", "b", "c"])
    assert.deepEqual(ids(rows), ["a", "b", "c"])
  }
  assert.deepEqual({ ...calculateKpis(rows) }, { miles: 170.2, reimbursement: 47, chargeOut: 42.55, trips: 3 })
})

test("adding a return leg preserves stop order and postcode snapshots without changing the source", () => {
  const next = journey.addReturnLeg(trip)
  assert.equal(trip.stop1, "")
  assert.equal(next.stop1, "Office")
  assert.equal(next.stop1Postcode, trip.finishPostcode)
  assert.equal(next.finishPoint, "Home")
  assert.equal(next.finishPostcode, trip.startPostcode)
  assert.equal(journey.legTotal(journey.resolveLegs(next, routes)), "73")
  assert.equal(journey.addReturnLeg(next), next)
  const full = { ...trip, stop1: "A", stop2: "B", stop3: "C", stop4: "D" }
  assert.equal(journey.addReturnLeg(full), full)
  assert.equal(journey.addReturnLeg({ ...trip, stop1: "Client" }).stop2, "Office")
})

test("changing an endpoint drops stale distances and preserves unchanged manual legs", () => {
  const manual = [{ from: "Home", to: "Office", distance: "37.4" }]
  const next = journey.resolveLegs({ ...trip, stop1: "Office", finishPoint: "Client" }, routes, manual)
  assert.equal(next[0].distance, "37.4")
  assert.equal(next[1].distance, "10.3")
  assert.equal(journey.legTotal(next), "47.7")
  assert.equal(journey.resolveLegs({ ...trip, finishPoint: "Somewhere else" }, routes, manual)[0].distance, "")
  const maps = [
    { from: "Home", to: "Office", distance: "38.1" },
    { from: "Office", to: "Home", distance: "37.9" },
  ]
  assert.equal(journey.legTotal(journey.resolveLegs(journey.addReturnLeg(trip), routes, maps)), "76")
})

test("repeat trips use today's defaults and keep the original client and postcodes", () => {
  const original = { ...rows[1], claimRate: "0.23", chargeRate: "0.65" }
  const repeated = journey.createJourney(original, defaults, () => "M1 1AA")
  assert.equal(repeated.date, defaults.date)
  assert.equal(repeated.status, "draft")
  assert.equal(repeated.claimRate, defaults.claimRate)
  assert.equal(repeated.chargeRate, defaults.chargeRate)
  assert.equal(repeated.startPostcode, original.startPostcode)
  assert.equal(repeated.stop1Postcode, "M1 1AA")
  assert.equal(repeated.description, original.description)
  assert.equal("id" in repeated, false)
  assert.equal("totalClaim" in repeated, false)
  assert.equal(log.getRecentTemplates([original, ...rows]).length, 3)
})

test("decimal miles, claim back-calculation and independent charge rates are supported", () => {
  assert.deepEqual(
    { ...journey.tripAmounts({ ...trip, totalMiles: "73.8" }) },
    { totalClaim: "10.33", totalCharge: "18.45" },
  )
  assert.equal(journey.milesForClaimAmount("14.00", "0.14"), "100.00")
  assert.equal(journey.milesForClaimAmount("14.00", "0"), null)
  assert.equal(journey.milesForClaimAmount("-2", "0.25"), null)
  assert.equal(journey.milesForClaimAmount("", "0.25"), null)
})

test("the trip form and AI saves use the current claim rate guard", () => {
  const { DEFAULT_CLAIM_RATE } = load("claim-rate")
  const current = { ...trip, totalMiles: "255.4", claimRate: DEFAULT_CLAIM_RATE }
  assert.equal(journey.tripAmounts(current).totalClaim, "53.63")
  for (const rate of ["021", "21", "-0.21", "1e-2", "0.21abc", ""]) {
    assert.equal(journey.tripAmounts({ ...current, claimRate: rate }).totalClaim, null)
    assert.equal(journey.milesForClaimAmount("53.63", rate), null)
  }
})

test("duplicate checks use date, ordered locations, available postcodes and numeric mileage", () => {
  const candidate = { ...rows[0], totalMiles: "50.00", startPostcode: "l11aa" }
  assert.equal(log.hasMatchingTrip(rows, candidate), true)
  assert.equal(log.hasMatchingTrip(rows, { ...candidate, date: "2027-01-25" }), false)
  assert.equal(log.hasMatchingTrip(rows, { ...candidate, totalMiles: "50.1" }), false)
  assert.equal(log.hasMatchingTrip(rows, { ...candidate, stop1: "Different stop" }), false)
  assert.equal(log.hasMatchingTrip(rows, { ...candidate, startPostcode: "W1A 1AA" }), false)
  assert.equal(log.hasMatchingTrip(rows, { ...candidate, totalMiles: "" }), false)
})

test("a multi-leg journey is only totalled when every distance is known", () => {
  const legs = journey.resolveLegs({ ...trip, stop1: "Office", finishPoint: "Unknown" }, routes)
  assert.equal(legs[0].distance, "36.5")
  assert.equal(journey.legTotal(legs), "")
  legs[1].distance = "2.8"
  assert.equal(journey.legTotal(legs), "39.3")
})
