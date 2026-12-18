import type { CoreCatalogue, DescriptorOf } from "@wellkin/core";
import { SettingsLayout } from "@wellkin/core/web";
import { Navigate, Outlet } from "react-router";
import { useAccountIndex, useAccountTabs } from "./account-tabs.ts";

type CoreText = DescriptorOf<CoreCatalogue>;

/** The My account shell: its tabs, each a page with its own URL, and the open tab's page. */
export function AccountLayout() {
  const tabs = useAccountTabs();
  return (
    <SettingsLayout
      title={{ key: "core.account.title" } satisfies CoreText}
      pages={tabs.map(({ label, path }) => ({ label: { key: label }, to: path }))}
    >
      <Outlet />
    </SettingsLayout>
  );
}

/**
 * `/account` opens the first tab available: Preferences when every module's tab is dark. Nothing
 * until the modules before it have answered, so a dark module's tab never opens.
 */
export function AccountIndex() {
  const path = useAccountIndex();
  return path === null ? null : <Navigate to={path} replace />;
}
