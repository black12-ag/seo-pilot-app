import {
  Bookmark,
  BookOpen,
  Bot,
  Brain,
  ChartLine,
  ClipboardCheck,
  FileCode,
  FileText,
  History,
  FilePenLine,
  Globe,
  GitCompare,
  Layers,
  LayoutDashboard,
  Lightbulb,
  Link2,
  MapPin,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { linkOptions } from "@tanstack/react-router";
import { GoogleGlyphMuted } from "@/client/features/gsc/GoogleGlyph";

const projectNavItems = [
  {
    to: "/p/$projectId" as const,
    label: "Dashboard",
    icon: LayoutDashboard,
    // Without exact matching, the index path is a prefix of every project
    // route and the Dashboard item would render active everywhere.
    activeOptions: { exact: true, includeSearch: false },
  },
  {
    to: "/p/$projectId/keywords" as const,
    label: "Keyword Research",
    icon: Search,
  },
  {
    to: "/p/$projectId/keyword-clusters" as const,
    label: "Keyword Clusters",
    icon: Layers,
  },
  {
    to: "/p/$projectId/keyword-gap" as const,
    label: "Keyword Gap",
    icon: GitCompare,
  },
  {
    to: "/p/$projectId/opportunities" as const,
    label: "Opportunities",
    icon: Lightbulb,
  },
  {
    to: "/p/$projectId/ai-visibility/sources" as const,
    label: "Citations and Sources",
    icon: BookOpen,
  },
  {
    to: "/p/$projectId/publishing" as const,
    label: "Publishing",
    icon: Send,
  },
  {
    to: "/p/$projectId/saved" as const,
    label: "Saved Keywords",
    icon: Bookmark,
  },
  {
    to: "/p/$projectId/rank-tracking" as const,
    label: "Rank Tracking",
    icon: TrendingUp,
  },
  {
    to: "/p/$projectId/local-seo" as const,
    label: "Local SEO",
    icon: MapPin,
  },
  {
    to: "/p/$projectId/search-performance" as const,
    label: "GSC Insights",
    icon: GoogleGlyphMuted,
  },
  {
    to: "/p/$projectId/domain" as const,
    label: "Domain Overview",
    icon: Globe,
  },
  {
    to: "/p/$projectId/backlinks" as const,
    label: "Backlinks",
    icon: Link2,
  },
  {
    to: "/p/$projectId/audit" as const,
    label: "Site Audit",
    icon: ClipboardCheck,
  },
  {
    to: "/p/$projectId/view-source" as const,
    label: "View Source",
    icon: FileCode,
  },
  {
    to: "/p/$projectId/activity" as const,
    label: "Activity Log",
    icon: History,
  },
  {
    to: "/p/$projectId/ai-visibility" as const,
    label: "Prompt Tracking",
    icon: ChartLine,
    activeOptions: { exact: true, includeSearch: false },
  },
  {
    to: "/p/$projectId/ai-visibility/research" as const,
    label: "Prompt Research",
    icon: Search,
  },
  {
    to: "/p/$projectId/prompt-explorer" as const,
    label: "Prompt Explorer",
    icon: MessageSquare,
  },
  {
    to: "/p/$projectId/sam" as const,
    label: "SAM Assistant",
    icon: Bot,
  },
  {
    to: "/p/$projectId/skills" as const,
    label: "Skills",
    icon: Sparkles,
  },
  {
    to: "/p/$projectId/content" as const,
    label: "Content",
    icon: FilePenLine,
  },
  {
    to: "/p/$projectId/reports" as const,
    label: "Reports",
    icon: FileText,
  },
  {
    to: "/p/$projectId/context" as const,
    label: "Context",
    icon: Brain,
  },
] as const;

// Project-independent. Rendered inside the project "AI Tools" group when a project
// is selected, and on its own (connectNavGroup) when none is.
const aiNavItem = linkOptions({
  to: "/ai" as const,
  label: "Agent setup",
  icon: Bot,
});

// Shown only when no project is selected; with a project, Agent setup lives in
// the "AI Tools" group below.
export const connectNavGroup = {
  label: "AI Tools",
  items: [aiNavItem],
};

function getProjectNavItems(projectId: string) {
  return linkOptions(
    projectNavItems.map((item) => ({
      ...item,
      params: { projectId },
      search: {},
    })),
  );
}

// Grouped by scope: "My Site" is the project's own domain (tracked data),
// "Research" is point-at-anything lookup tools.
export function getProjectNavGroups(projectId: string) {
  const all = getProjectNavItems(projectId);
  const byPath = (path: (typeof projectNavItems)[number]["to"]) =>
    all.find((i) => i.to === path)!;

  return [
    {
      label: "Overview",
      items: [
        byPath("/p/$projectId"),
        byPath("/p/$projectId/opportunities"),
        byPath("/p/$projectId/activity"),
      ],
    },
    {
      label: "Research",
      items: [
        byPath("/p/$projectId/keywords"),
        byPath("/p/$projectId/keyword-clusters"),
        byPath("/p/$projectId/keyword-gap"),
        byPath("/p/$projectId/domain"),
        byPath("/p/$projectId/backlinks"),
      ],
    },
    {
      label: "AI Visibility",
      items: [
        byPath("/p/$projectId/ai-visibility/research"),
        byPath("/p/$projectId/prompt-explorer"),
        byPath("/p/$projectId/ai-visibility"),
        byPath("/p/$projectId/ai-visibility/sources"),
      ],
    },
    {
      label: "My Site",
      items: [
        byPath("/p/$projectId/search-performance"),
        byPath("/p/$projectId/rank-tracking"),
        byPath("/p/$projectId/local-seo"),
        byPath("/p/$projectId/saved"),
        byPath("/p/$projectId/audit"),
        byPath("/p/$projectId/view-source"),
      ],
    },
    {
      label: "AI Tools",
      items: [
        byPath("/p/$projectId/sam"),
        byPath("/p/$projectId/skills"),
        byPath("/p/$projectId/content"),
        byPath("/p/$projectId/publishing"),
        byPath("/p/$projectId/reports"),
        byPath("/p/$projectId/context"),
        aiNavItem,
      ],
    },
  ];
}

export const dataforseoHelpLinkOptions = linkOptions({
  to: "/help/dataforseo-api-key",
});
