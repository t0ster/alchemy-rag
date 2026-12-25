import {
  AudioLines, BookOpen, Bot, ChartColumn, ChartPie, CircleQuestionMark, Command, Database, File, FileChartColumn, Folder, Frame,
  GalleryVerticalEnd, LayoutDashboard, List, Map, Search, Settings2, SquareTerminal, Terminal, Users,
} from "lucide";
import { Dashboard01, type DashboardData } from "../components/blocks/dashboard-01.ts";
import { Login03 } from "../components/blocks/login-03.ts";
import { Login04 } from "../components/blocks/login-04.ts";
import type { LoginControl } from "../components/blocks/login.ts";
import { type NavControl, Placeholder } from "../components/blocks/nav.ts";
import { Sidebar03 } from "../components/blocks/sidebar-03.ts";
import { Sidebar07 } from "../components/blocks/sidebar-07.ts";
import { type SidebarState, sidebarStart } from "../components/ui/sidebar.ts";
import { documents, visitors } from "./dashboard-data.ts";
import { demo, type DemoMessage, type Entry, type Set } from "./demo.ts";
import { portrait } from "./pictures.ts";
import placeholder from "./placeholder.svg";

// Each block here is a function of plain data. A state is that function with
// other data, so what you see here is what the app draws.

const user = { name: "shadcn", email: "m@example.com", avatar: portrait("CN", 250), initials: "CN" };
const path = [{ title: "Build Your Application" }, { title: "Data Fetching" }];

interface NavModel {
  readonly sidebar: SidebarState;
  readonly menu: string | null;
  readonly sections: Readonly<Record<string, boolean>>;
}
const navStart: NavModel = { sidebar: sidebarStart, menu: null, sections: {} };

const navOf = (model: NavModel, set: Set<NavModel>): NavControl<DemoMessage> => ({
  sidebar: { state: model.sidebar, onChange: (sidebar) => set({ sidebar }) },
  menu: model.menu,
  onMenu: (menu) => set({ menu }),
  sections: {
    isOpen: (id, initial) => model.sections[id] ?? initial,
    toggle: (id, open) => set({ sections: { ...model.sections, [id]: open } }),
  },
});

const cards = [
  { title: "Total Revenue", value: "$1,250.00", change: "+12.5%", trend: "up", summary: "Trending up this month", detail: "Visitors for the last 6 months" },
  { title: "New Customers", value: "1,234", change: "-20%", trend: "down", summary: "Down 20% this period", detail: "Acquisition needs attention" },
  { title: "Active Accounts", value: "45,678", change: "+12.5%", trend: "up", summary: "Strong user retention", detail: "Engagement exceed targets" },
  { title: "Growth Rate", value: "4.5%", change: "+4.5%", trend: "up", summary: "Steady performance increase", detail: "Meets growth projections" },
] as const;
const full: DashboardData = { cards, visitors, documents };
const empty: DashboardData = {
  cards: cards.map(({ title }) => ({
    title,
    value: title === "Total Revenue" ? "$0.00" : title === "Growth Rate" ? "0%" : "0",
    change: "0%",
    trend: "flat",
    summary: "Nothing to compare yet",
    detail: "Starts with your first customer",
  })),
  visitors: [],
  documents: [],
};

const dashboard = (name: string, data: DashboardData | "loading" | "error") =>
  demo(`Dashboard01${name}`, { ...navStart, data }, (h, model, set) =>
    Dashboard01(h, {
      nav: navOf(model, set),
      logo: Command,
      company: "Acme Inc.",
      title: "Documents",
      main: [
        { title: "Dashboard", icon: LayoutDashboard },
        { title: "Lifecycle", icon: List },
        { title: "Analytics", icon: ChartColumn },
        { title: "Projects", icon: Folder },
        { title: "Team", icon: Users },
      ],
      documents: [
        { title: "Data Library", icon: Database },
        { title: "Reports", icon: FileChartColumn },
        { title: "Word Assistant", icon: File },
      ],
      secondary: [
        { title: "Settings", icon: Settings2 },
        { title: "Get Help", icon: CircleQuestionMark },
        { title: "Search", icon: Search },
      ],
      user,
      data:
        model.data === "error"
          ? { error: "The server didn't answer. Your documents are safe.", onRetry: set({ data: "loading" }, { data: full }) }
          : model.data,
    }),
  );

const sidebar07 =
  demo("Sidebar07", { ...navStart, team: "Acme Inc" }, (h, model, set) =>
    Sidebar07(h, {
      nav: navOf(model, set),
      teams: [
        { name: "Acme Inc", logo: GalleryVerticalEnd, plan: "Enterprise" },
        { name: "Acme Corp.", logo: AudioLines, plan: "Startup" },
        { name: "Evil Corp.", logo: Terminal, plan: "Free" },
      ],
      team: model.team,
      onTeam: (team) => set({ team }),
      items: [
        { title: "Playground", icon: SquareTerminal, isActive: true, items: links("History", "Starred", "Settings") },
        { title: "Models", icon: Bot, items: links("Genesis", "Explorer", "Quantum") },
        { title: "Documentation", icon: BookOpen, items: links("Introduction", "Get Started", "Tutorials", "Changelog") },
        { title: "Settings", icon: Settings2, items: links("General", "Team", "Billing", "Limits") },
      ],
      projects: [
        { title: "Design Engineering", icon: Frame },
        { title: "Sales & Marketing", icon: ChartPie },
        { title: "Travel", icon: Map },
      ],
      user,
      path,
      children: Placeholder(h),
    }),
  );

const links = (...titles: ReadonlyArray<string>) => titles.map((title) => ({ title }));

const sidebar03 = (name: string, loaded: boolean) =>
  demo(`Sidebar03${name}`, navStart, (h, model, set) =>
    Sidebar03(h, {
      nav: navOf(model, set),
      icon: GalleryVerticalEnd,
      title: "Documentation",
      subtitle: "v1.0.0",
      items: loaded
        ? [
            { title: "Getting Started", items: links("Installation", "Project Structure") },
            {
              title: "Build Your Application",
              items: links(
                "Routing", "Data Fetching", "Rendering", "Caching", "Styling", "Optimizing", "Configuring", "Testing", "Authentication",
                "Deploying", "Upgrading", "Examples",
              ).map((item) => ({ ...item, isActive: item.title === "Data Fetching" })),
            },
            {
              title: "API Reference",
              items: links("Components", "File Conventions", "Functions", "next.config.js Options", "CLI", "Edge Runtime"),
            },
            { title: "Architecture", items: links("Accessibility", "Fast Refresh", "Next.js Compiler", "Supported Browsers", "Turbopack") },
            { title: "Community", items: links("Contribution Guide") },
          ]
        : undefined,
      path,
      children: Placeholder(h),
    }),
  );

interface LoginModel {
  readonly email: string;
  readonly password: string;
  readonly busy: boolean;
  readonly error: string | undefined;
}
const loginStart: LoginModel = { email: "", password: "", busy: false, error: undefined };
const filled = { ...loginStart, email: "m@example.com", password: "password" };
const loginStates = [
  { name: "Default", start: loginStart },
  { name: "Submitting", start: { ...filled, busy: true } },
  { name: "Wrong password", start: { ...filled, error: "The email or password is wrong." } },
];
/** The sample server turns every password down. */
const loginOf = (model: LoginModel, set: Set<LoginModel>): LoginControl<DemoMessage> => ({
  ...model,
  onEmail: (email) => set({ email }),
  onPassword: (password) => set({ password, error: undefined }),
  onSubmit: set({ busy: true, error: undefined }, { busy: false, error: "The email or password is wrong." }),
});

/** Every block's page, by its name in the URL, in the order of the menu. */
export const screens: ReadonlyArray<readonly [name: string, entry: Entry]> = Object.entries<Entry>({
  "dashboard-01": {
    title: "Dashboard",
    description: "A dashboard with sidebar, charts and data table.",
    examples: [
      { name: "Default", demo: dashboard("Default", full) },
      { name: "Loading", demo: dashboard("Loading", "loading") },
      { name: "Empty", demo: dashboard("Empty", empty) },
      { name: "Error", demo: dashboard("Error", "error") },
    ],
  },
  "sidebar-07": {
    title: "Sidebar to icons",
    description: "A sidebar that collapses to icons.",
    examples: [{ name: "Default", demo: sidebar07 }],
  },
  "sidebar-03": {
    title: "Sidebar with submenus",
    description: "A sidebar with submenus.",
    examples: [
      { name: "Default", demo: sidebar03("Default", true) },
      { name: "Loading", demo: sidebar03("Loading", false) },
    ],
  },
  "login-03": {
    title: "Login on a muted page",
    description: "A login page with a muted background color.",
    examples: loginStates.map(({ name, start }) => ({
      name,
      demo: demo("Login03", start, (h, model, set) =>
        Login03(h, { login: loginOf(model, set), logo: GalleryVerticalEnd, company: "Acme Inc." }),
      ),
    })),
  },
  "login-04": {
    title: "Login with an image",
    description: "A login page with form and image.",
    examples: loginStates.map(({ name, start }) => ({
      name,
      demo: demo("Login04", start, (h, model, set) =>
        Login04(h, { login: loginOf(model, set), company: "Acme Inc", image: placeholder }),
      ),
    })),
  },
});
