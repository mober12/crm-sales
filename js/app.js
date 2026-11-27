import { ACTIVE_STAGES, activities, clients, deals } from "./data.js";
import { countLabel, formatMoney, percent } from "./format.js";
import {
  getActivityStats,
  getFunnelStats,
  getManagerLoad,
  getPipelineStats,
  getWinStats,
  groupActivities,
  indexById,
  sortClientsForDisplay,
  sortDealsForTable,
} from "./selectors.js";
import {
  renderActivityCard,
  renderClientCard,
  renderDealRows,
  renderDoneActivity,
  renderFunnelStage,
  renderManagerRow,
  renderMetric,
} from "./render.js";
import {
  animateCounters,
  initClientDelegation,
  initDealModal,
  initTabs,
  showSkeleton,
  showToast,
} from "./ui.js";

const dealForms = ["сделка", "сделки", "сделок"];
const clientForms = ["клиент", "клиента", "клиентов"];
const closedStages = ["won", "lost"];

function mount(selector, nodes) {
  const target = document.querySelector(selector);
  if (!target) return;
  target.replaceChildren(...nodes);
}

function setText(selector, text) {
  const target = document.querySelector(selector);
  if (target) target.textContent = text;
}

function buildMetrics() {
  const pipeline = getPipelineStats(deals);
  const win = getWinStats(deals);
  const activityStats = getActivityStats(activities);

  return [
    {
      index: "01",
      label: "В работе",
      value: formatMoney(pipeline.total, { compact: true }),
      hint: `${countLabel(pipeline.count, dealForms)} на активных этапах`,
      featured: true,
    },
    {
      index: "02",
      label: "Средняя в работе",
      value: formatMoney(
        pipeline.count > 0 ? Math.round(pipeline.total / pipeline.count) : 0,
        { compact: true },
      ),
      hint: `Всего в базе — ${countLabel(deals.length, dealForms)}`,
    },
    {
      index: "03",
      label: "Конверсия",
      value: percent(win.rate),
      hint: `${countLabel(win.won, ["победа", "победы", "побед"])} · ${countLabel(win.lost, ["проигрыш", "проигрыша", "проигрышей"])}`,
    },
    {
      index: "04",
      label: "Задачи на сегодня",
      value: String(activityStats.today),
      hint: `${activityStats.overdue} просрочено · ${activityStats.open} в работе`,
    },
  ];
}

const activityStats = getActivityStats(activities);
const clientsById = indexById(clients);
let allDeals = sortDealsForTable(deals);
let currentFilter = "all";

const funnel = getFunnelStats(deals);
const maxFunnelTotal = Math.max(...funnel.map((stage) => stage.total));

mount(
  "#funnel-list",
  funnel.map((stage) => renderFunnelStage(stage, maxFunnelTotal)),
);
setText(
  "#pipeline-summary",
  `${formatMoney(getPipelineStats(deals).total, { compact: true })} в работе`,
);

const managers = getManagerLoad(deals);
const maxManagerTotal = Math.max(...managers.map((manager) => manager.total));

mount(
  "#manager-list",
  managers.map((manager) => renderManagerRow(manager, maxManagerTotal)),
);

const activityGroups = groupActivities(activities);
const openActivities = [
  ...activityGroups.overdue,
  ...activityGroups.today,
  ...activityGroups.upcoming,
];

mount(
  "#activity-list",
  openActivities.map((activity) =>
    renderActivityCard(activity, clientsById.get(activity.clientId)),
  ),
);
mount(
  "#done-list",
  activityGroups.done.map((activity) =>
    renderDoneActivity(activity, clientsById.get(activity.clientId)),
  ),
);
setText(
  "#activities-summary",
  `${activityStats.open} в работе · ${activityStats.overdue} просрочено`,
);

const activeClients = clients.filter((client) => client.status === "active").length;
setText(
  "#clients-summary",
  `${countLabel(clients.length, clientForms)} · ${activeClients} активных`,
);

function visibleDeals() {
  if (currentFilter === "active") {
    return allDeals.filter((deal) => ACTIVE_STAGES.includes(deal.stage));
  }
  if (currentFilter === "closed") {
    return allDeals.filter((deal) => closedStages.includes(deal.stage));
  }
  return allDeals;
}

function mountDeals() {
  const rows = visibleDeals();
  mount("#deal-rows", renderDealRows(rows, clientsById));
  setText(
    "#deals-summary",
    `${countLabel(rows.length, dealForms)} · ${
      currentFilter === "all" ? "по этапам и дате закрытия" : "выбранный фильтр"
    }`,
  );
}

function updateCounters() {
  const counters = {
    deals: deals.length,
    "open-activities": activityStats.open,
    clients: clients.length,
    "done-activities": activityStats.done,
  };

  Object.entries(counters).forEach(([key, value]) => {
    document.querySelectorAll(`[data-count="${key}"]`).forEach((node) => {
      node.textContent = String(value);
    });
  });
}

initTabs((filter) => {
  currentFilter = filter;
  mountDeals();
});

initDealModal(({ title, amount, email }) => {
  deals.unshift({
    id: `d-${Date.now()}`,
    title,
    clientId: clients[0].id,
    amount,
    currency: "RUB",
    stage: "new",
    probability: 10,
    owner: "Умар Муиддинов",
    source: email,
    createdAt: new Date().toISOString(),
    expectedCloseAt: "2026-12-31",
    history: [],
  });

  allDeals = sortDealsForTable(deals);
  document.querySelector("#tab-all").click();
  mount("#metric-list", buildMetrics().map(renderMetric));
  updateCounters();
  animateCounters();
});

initClientDelegation((company) => {
  showToast(`Клиент: ${company}`, "info");
});

showSkeleton();
mount("#client-list", sortClientsForDisplay(clients).map(renderClientCard));
mountDeals();
updateCounters();

window.setTimeout(() => {
  mount("#metric-list", buildMetrics().map(renderMetric));
  animateCounters();
}, 500);
