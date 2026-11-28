type SearchEntry = {
  id: string;
  label: string;
  description: string;
  href: string;
  group: string;
};

type Notifications = {
  id: string;
  actor: string;
  action: string;
  target: string;
  href: string;
  time: string;
  isUnread: boolean;
};

export type {SearchEntry, Notifications}