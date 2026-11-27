import {
  ACTIVITY_STATUSES,
  ACTIVITY_TYPES,
  CLIENT_SEGMENTS,
  CLIENT_STATUSES,
  DEAL_STAGES,
} from "./data.js";
import {
  countLabel,
  formatDateWithYear,
  formatDateTime,
  formatMoney,
  initials,
  percent,
  telHref,
} from "./format.js";

/**
 * Небольшой конструктор DOM-узлов.
 * Никакого innerHTML: только createElement, атрибуты и текстовые узлы.
 */
function create(tag, options = {}, children = []) {
  const node = document.createElement(tag);
  const { className, text, attrs, dataset, style } = options;

  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);

  if (attrs) {
    Object.entries(attrs).forEach(([name, value]) => {
      if (value !== undefined && value !== null) node.setAttribute(name, value);
    });
  }

  if (dataset) {
    Object.entries(dataset).forEach(([name, value]) => {
      if (value !== undefined && value !== null) node.dataset[name] = value;
    });
  }

  if (style) {
    Object.entries(style).forEach(([name, value]) => {
      node.style.setProperty(name, value);
    });
  }

  children
    .filter((child) => child !== null && child !== undefined && child !== false)
    .forEach((child) => node.append(child));

  return node;
}

function timeElement(isoDate, label) {
  return create("time", {
    text: label,
    attrs: { datetime: isoDate },
  });
}

function badge(label, tone) {
  return create("span", {
    className: "badge",
    text: label,
    dataset: { tone },
  });
}

export function renderMetric(metric) {
  const article = create(
    "article",
    { className: metric.featured ? "metric metric--featured" : "metric" },
    [
      create("p", { className: "metric-top" }, [
        create("span", { className: "metric-label", text: metric.label }),
        create("span", {
          className: "metric-index",
          text: metric.index,
          attrs: { "aria-hidden": "true" },
        }),
      ]),
      create("p", { className: "metric-value", text: metric.value }),
      create("p", { className: "metric-hint", text: metric.hint }),
    ],
  );

  return create("li", {}, [article]);
}

export function renderFunnelStage(stage, maxTotal) {
  const fill =
    maxTotal > 0 && stage.total > 0
      ? Math.max(4, Math.round((stage.total / maxTotal) * 100))
      : 0;

  const header = create("header", {}, [
    create("h3", { text: stage.label }),
    create("p", { className: "funnel-meta" }, [
      create("span", {
        text: countLabel(stage.count, ["сделка", "сделки", "сделок"]),
      }),
      create("span", { text: formatMoney(stage.total, { compact: true }) }),
    ]),
  ]);

  const track = create(
    "span",
    {
      className: "funnel-track",
      attrs: { "aria-hidden": "true" },
    },
    [
      create("span", {
        className: "funnel-fill",
        style: { "--fill": `${fill}%` },
      }),
    ],
  );

  return create(
    "li",
    { className: "funnel-stage", dataset: { stage: stage.id } },
    [header, track],
  );
}

export function renderManagerRow(manager, maxTotal) {
  const fill =
    maxTotal > 0 && manager.total > 0
      ? Math.max(6, Math.round((manager.total / maxTotal) * 100))
      : 0;

  const head = create("header", { className: "manager-head" }, [
    create("span", {
      className: "manager-avatar",
      text: initials(manager.owner),
      attrs: { "aria-hidden": "true" },
    }),
    create("p", { className: "manager-meta" }, [
      create("span", { className: "manager-name", text: manager.owner }),
      create("span", {
        className: "manager-count",
        text: countLabel(manager.count, ["сделка", "сделки", "сделок"]),
      }),
    ]),
    create("span", {
      className: "manager-amount",
      text: formatMoney(manager.total, { compact: true }),
    }),
  ]);

  const track = create(
    "span",
    { className: "manager-track", attrs: { "aria-hidden": "true" } },
    [
      create("span", {
        className: "manager-fill",
        style: { "--fill": `${fill}%` },
      }),
    ],
  );

  return create("li", { className: "manager-row" }, [head, track]);
}

export function renderDealRow(deal, client) {
  const stage = DEAL_STAGES[deal.stage];

  return create("tr", {}, [
    create("th", { attrs: { scope: "row" } }, [
      create("span", { className: "deal-title", text: deal.title }),
      create("span", {
        className: "deal-client",
        text: client ? client.company : "Клиент не найден",
      }),
      create("span", { className: "deal-stage-inline" }, [
        badge(stage.label, stage.tone),
      ]),
    ]),
    create("td", {}, [badge(stage.label, stage.tone)]),
    create("td", {
      className: "num",
      text: formatMoney(deal.amount),
    }),
    create("td", {
      className: "num",
      text: percent(deal.probability),
    }),
    create("td", { text: deal.owner }),
    create("td", {}, [
      timeElement(
        deal.expectedCloseAt,
        formatDateWithYear(deal.expectedCloseAt),
      ),
    ]),
  ]);
}

export function renderDealRows(deals, clientsById) {
  if (deals.length === 0) {
    return [
      create("tr", {}, [
        create("td", { className: "empty-state-cell", attrs: { colspan: "6" } }, [
          create("p", { className: "empty-state" }, [
            create("span", { text: "◎", attrs: { "aria-hidden": "true" } }),
            create("span", { text: "Сделок по этому фильтру нет" }),
          ]),
        ]),
      ]),
    ];
  }

  return deals.map((deal) => renderDealRow(deal, clientsById.get(deal.clientId)));
}

export function renderActivityCard(activity, client) {
  const status = ACTIVITY_STATUSES[activity.status];
  const priority =
    activity.priority === "high"
      ? create("span", { className: "priority", text: " · высокий приоритет" })
      : null;

  const card = create(
    "article",
    {
      className: "activity-card",
      dataset: { status: activity.status },
    },
    [
      create("header", { className: "activity-top" }, [
        create("p", {
          className: "activity-type",
          text: ACTIVITY_TYPES[activity.type],
        }),
        timeElement(activity.dueAt, formatDateTime(activity.dueAt)),
      ]),
      create("h3", { text: activity.title }),
      create("p", { className: "activity-note", text: activity.description }),
      activity.checklist.length > 0
        ? create(
            "ul",
            { className: "activity-checklist", attrs: { role: "list" } },
            activity.checklist.map((item) =>
              create("li", {
                text: item.label,
                dataset: { done: String(item.done) },
              }),
            ),
          )
        : null,
      create("footer", { className: "activity-foot" }, [
        create("span", {
          className: "activity-client",
          text: client ? client.company : "Клиент не найден",
        }),
        badge(status.label, status.tone),
        create("p", { className: "activity-owner" }, [
          create("span", { text: activity.owner }),
          priority,
        ]),
      ]),
    ],
  );

  return create("li", {}, [card]);
}

export function renderDoneActivity(activity, client) {
  return create("li", {}, [
    create("span", { className: "done-item-title", text: activity.title }),
    create("span", {
      className: "done-item-client",
      text: client ? client.company : "Клиент не найден",
    }),
    timeElement(activity.dueAt, formatDateTime(activity.dueAt)),
  ]);
}

export function renderClientCard(client) {
  const status = CLIENT_STATUSES[client.status] ?? {
    label: client.status,
    tone: "neutral",
  };

  const card = create("article", { className: "client-card" }, [
    create("header", { className: "client-head" }, [
      create("p", {
        className: "client-segment",
        text: `${CLIENT_SEGMENTS[client.segment]} · ${client.city}`,
      }),
      badge(status.label, status.tone),
      create("h3", { text: client.company }),
    ]),
    create(
      "p",
      { className: "client-person", text: client.contactName },
      [create("span", { text: client.contactRole })],
    ),
    create("address", { className: "client-contacts" }, [
      create("a", {
        text: client.email,
        attrs: { href: `mailto:${client.email}` },
      }),
      create("a", {
        text: client.phone,
        attrs: { href: telHref(client.phone) },
      }),
    ]),
    create(
      "ul",
      { className: "tag-list", attrs: { role: "list" } },
      client.tags.map((tag) => create("li", { text: tag })),
    ),
    create("footer", { className: "client-foot" }, [
      create("p", { className: "client-touch-label", text: "Последний контакт" }),
      create("p", { className: "client-touch-meta" }, [
        timeElement(client.lastTouch.date, formatDateTime(client.lastTouch.date)),
        ` · ${client.lastTouch.channel.toLowerCase()}`,
      ]),
      create("p", {
        className: "client-touch-note",
        text: client.lastTouch.summary,
      }),
    ]),
  ]);

  return create("li", {}, [card]);
}
