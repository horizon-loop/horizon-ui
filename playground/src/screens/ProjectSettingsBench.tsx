import { useState } from "react";
import { Accordion, Button, Dialog, DropdownMenu, FormField, IconButton, Icons, Select, Switch, TabPanel, Tabs, TextField } from "@horizonloop/ui";
import { channels, initialSettings, save, visibilities, type Member, type Settings } from "../../../scripts/agent-bench/settings";

const TABS = [
  { value: "general", label: "General" },
  { value: "members", label: "Members" },
  { value: "notifications", label: "Notifications" },
];

/** The agent bench's task screen: UI SDK's project settings (three tabs, 24 members with a row menu, a remove confirm, an
 * accordion of switches, Save), built only from HorizonUI components. The harness reads its saves from `window.__benchSave`. */
export function ProjectSettingsBench() {
  const [settings, setSettings] = useState(initialSettings);
  const [removing, setRemoving] = useState<Member | null>(null);
  const update = (patch: Partial<Settings>) => setSettings((current) => ({ ...current, ...patch }));
  const toggleRole = (id: string) => setSettings((current) => ({
    ...current,
    members: current.members.map((m) => (m.id === id ? { ...m, role: m.role === "admin" ? "member" : "admin" } : m)),
  }));
  return (
    <main className="flex flex-col gap-4 p-6 text-hz-fg" style={{ maxWidth: 420 }}>
      <h1 className="m-0 text-hz-xl font-semibold">Project settings</h1>
      <Tabs aria-label="Settings" items={TABS} defaultValue="general">
        <TabPanel value="general" className="flex flex-col gap-4">
          <FormField label="Project name">
            <TextField value={settings.name} onChange={(e) => update({ name: e.currentTarget.value })} />
          </FormField>
          <FormField label="Visibility">
            <Select options={visibilities} value={settings.visibility} onValueChange={(visibility) => update({ visibility })} />
          </FormField>
        </TabPanel>
        <TabPanel value="members">
          <ul className="m-0 flex list-none flex-col p-0">
            {settings.members.map((member) => (
              <li key={member.id} className="flex items-center gap-2 py-1">
                <span className="min-w-0 flex-1 text-hz-fg">{member.name}</span>
                <span>{member.role === "admin" ? "Admin" : "Member"}</span>
                <DropdownMenu
                  align="end"
                  trigger={<IconButton variant="ghost" size="sm" label={`Actions for ${member.name}`} icon={<Icons.MoreHorizontal />} />}
                  items={[
                    { id: "role", label: member.role === "admin" ? "Make member" : "Make admin", onSelect: () => toggleRole(member.id) },
                    { id: "remove", label: "Remove", danger: true, onSelect: () => setRemoving(member) },
                  ]}
                />
              </li>
            ))}
          </ul>
        </TabPanel>
        <TabPanel value="notifications">
          <Accordion
            items={channels.map((channel) => ({
              value: channel.value,
              title: channel.label,
              content: (
                <div className="flex flex-col gap-3">
                  {channel.notifications.map((item) => (
                    <Switch
                      key={item.value}
                      checked={settings[channel.value][item.value]}
                      onCheckedChange={(on) => setSettings((current) => ({ ...current, [channel.value]: { ...current[channel.value], [item.value]: on } }))}
                    >
                      {item.label}
                    </Switch>
                  ))}
                </div>
              ),
            }))}
          />
        </TabPanel>
      </Tabs>
      <Dialog
        open={removing !== null}
        trigger={null}
        onOpenChange={(open) => { if (!open) setRemoving(null); }}
        size="sm"
        title={`Remove ${removing?.name ?? ""}?`}
        description="They lose access to this project right away."
        footer={
          <>
            <Button variant="ghost" onClick={() => setRemoving(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                const id = removing?.id;
                setSettings((current) => ({ ...current, members: current.members.filter((m) => m.id !== id) }));
                setRemoving(null);
              }}
            >
              Remove
            </Button>
          </>
        }
      />
      <Button variant="primary" className="self-start" onClick={() => save(settings)}>Save settings</Button>
    </main>
  );
}
