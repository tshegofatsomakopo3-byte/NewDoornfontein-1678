import { Route, Switch } from "wouter";
import { Provider } from "./components/provider";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";
import { Workspace } from "./features/shell";
import { About, Pricing, Privacy, Storefront } from "./features/public";
export default function App() {
  return (
    <Provider>
      <Switch>
        <Route path="/">
          <Workspace />
        </Route>
        <Route path="/workspace">
          <Workspace />
        </Route>
        <Route path="/workspace/:page">{(p) => <Workspace page={p.page} />}</Route>
        <Route path="/about" component={About} />
        <Route path="/pricing" component={Pricing} />
        <Route path="/privacy" component={Privacy} />
        <Route path="/store/:slug">{(p) => <Storefront slug={p.slug} />}</Route>
        <Route>
          <Workspace page="not-found" />
        </Route>
      </Switch>
      {import.meta.env.DEV && <AgentFeedback />}
      <RunableBadge />
    </Provider>
  );
}
