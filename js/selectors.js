import {
  ACTIVE_STAGES,
  DEAL_STAGE_ORDER,
  DEAL_STAGES,
  DEMO_DATE,
} from "./data.js";
import { datePart } from "./format.js";

export function indexById(records) {
  return new Map(records.map((record) => [record.id, record]));
}

export function getActiveDeals(deals) {
  return deals.filter((deal) => ACTIVE_STAGES.includes(deal.stage));
}

export function getPipelineStats(deals) {
  const active = getActiveDeals(deals);

  return {
    count: active.length,
    total: active.reduce((sum, deal) => sum + deal.amount, 0),
  };
}

export function getWinStats(deals) {
  const won = deals.filter((deal) => deal.stage === "won").length;
  const lost = deals.filter((deal) => deal.stage === "lost").length;
  const decided = won + lost;

  return {
    won,
    lost,
    rate: decided === 0 ? 0 : (won / decided) * 100,
  };
}

export function getActivityStats(activities) {
  const overdue = activities.filter((item) => item.status === "overdue");
  const today = activities.filter(
    (item) => item.status === "planned" && datePart(item.dueAt) === DEMO_DATE,
  );
  const upcoming = activities.filter(
    (item) => item.status === "planned" && datePart(item.dueAt) > DEMO_DATE,
  );
  const done = activities.filter((item) => item.status === "done");

  return {
    overdue: overdue.length,
    today: today.length,
    upcoming: upcoming.length,
    done: done.length,
    open: overdue.length + today.length + upcoming.length,
  };
}

export function getFunnelStats(deals) {
  return DEAL_STAGE_ORDER.map((stageId) => {
    const stageDeals = deals.filter((deal) => deal.stage === stageId);

    return {
      id: stageId,
      label: DEAL_STAGES[stageId].label,
      count: stageDeals.length,
      total: stageDeals.reduce((sum, deal) => sum + deal.amount, 0),
    };
  });
}

export function getManagerLoad(deals) {
  const byOwner = new Map();

  getActiveDeals(deals).forEach((deal) => {
    const current = byOwner.get(deal.owner) ?? { owner: deal.owner, count: 0, total: 0 };
    current.count += 1;
    current.total += deal.amount;
    byOwner.set(deal.owner, current);
  });

  return [...byOwner.values()].sort((a, b) => b.total - a.total);
}

export function sortDealsForTable(deals) {
  return [...deals].sort((a, b) => {
    const rankDelta = DEAL_STAGES[a.stage].rank - DEAL_STAGES[b.stage].rank;
    if (rankDelta !== 0) return rankDelta;

    return a.expectedCloseAt.localeCompare(b.expectedCloseAt);
  });
}

const CLIENT_STATUS_RANK = {
  active: 0,
  qualified: 1,
  lead: 2,
  paused: 3,
  churned: 4,
};

export function sortClientsForDisplay(clients) {
  return [...clients].sort((a, b) => {
    const rankDelta =
      (CLIENT_STATUS_RANK[a.status] ?? 9) - (CLIENT_STATUS_RANK[b.status] ?? 9);
    if (rankDelta !== 0) return rankDelta;

    return b.lastTouch.date.localeCompare(a.lastTouch.date);
  });
}

export function groupActivities(activities) {
  const overdue = activities
    .filter((item) => item.status === "overdue")
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));

  const today = activities
    .filter(
      (item) => item.status === "planned" && datePart(item.dueAt) === DEMO_DATE,
    )
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));

  const upcoming = activities
    .filter(
      (item) => item.status === "planned" && datePart(item.dueAt) > DEMO_DATE,
    )
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));

  const done = activities
    .filter((item) => item.status === "done")
    .sort((a, b) => b.dueAt.localeCompare(a.dueAt));

  return { overdue, today, upcoming, done };
}
