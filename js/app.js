import { activities, clients, deals } from "./data.js";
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
  renderDealRow,
  renderDoneActivity,
  renderFunnelStage,
  renderManagerRow,
  renderMetric,
} from "./render.js";

const dealForms = ["сделка", "сделки", "сделок"];
const clientForms = ["клиент", "клиента", "клиентов"];

function mount(selector, nodes) {
  const target = document.querySelector(selector);
  if (!target) return;
  target.replaceChildren(...nodes);
}

function setText(selector, text) {
  const target = document.querySelector(selector);
  if (target) target.textContent = text;
}

const pipeline = getPipelineStats(deals);
const win = getWinStats(deals);
const activityStats = getActivityStats(activities);
const activeClients = clients.filter((client) => client.status === "active").length;

const metrics = [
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
      pipeline.count > 0
        ? Math.round(pipeline.total / pipeline.count)
        : 0,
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

mount("#metric-list", metrics.map(renderMetric));

const funnel = getFunnelStats(deals);
const maxFunnelTotal = Math.max(...funnel.map((stage) => stage.total));

mount(
  "#funnel-list",
  funnel.map((stage) => renderFunnelStage(stage, maxFunnelTotal)),
);
setText(
  "#pipeline-summary",
  `${formatMoney(pipeline.total, { compact: true })} в работе`,
);

const managers = getManagerLoad(deals);
const maxManagerTotal = Math.max(...managers.map((manager) => manager.total));

mount(
  "#manager-list",
  managers.map((manager) => renderManagerRow(manager, maxManagerTotal)),
);

const clientsById = indexById(clients);
const sortedDeals = sortDealsForTable(deals);

mount(
  "#deal-rows",
  sortedDeals.map((deal) => renderDealRow(deal, clientsById.get(deal.clientId))),
);
setText(
  "#deals-summary",
  `${countLabel(deals.length, dealForms)} · по этапам и дате закрытия`,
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

mount("#client-list", sortClientsForDisplay(clients).map(renderClientCard));
setText(
  "#clients-summary",
  `${countLabel(clients.length, clientForms)} · ${activeClients} активных`,
);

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
