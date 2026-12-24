import { beforeEach, expect, it } from "vitest";

import { asOrg, describeDb, makeOrg, resetDatabase } from "@/test/db";
import { createPreset, deletePreset, listPresets, updatePreset } from "./presets";
import { getOrgSettingsView, updateOrgSettings } from "./settings";

const preset = { label: "Sunday", widgetType: "clock", config: { format24h: true } };

describeDb("presets", () => {
  beforeEach(resetDatabase);

  it("saves, renames and deletes a preset", async () => {
    const grace = await makeOrg("Grace");
    await asOrg(grace, async () => {
      const { id } = await createPreset(preset);
      await updatePreset(id, { label: "Midweek" });
      expect(await listPresets()).toMatchObject([{ ...preset, id, label: "Midweek" }]);
      await deletePreset(id);
      expect(await listPresets()).toEqual([]);
      await expect(updatePreset(id, { label: "Gone" })).rejects.toThrow(/was deleted/);
    });
  });

  it("keeps one church out of another's presets", async () => {
    const grace = await makeOrg("Grace");
    const hope = await makeOrg("Hope");
    const { id } = await asOrg(grace, () => createPreset(preset));
    await asOrg(hope, async () => {
      expect(await listPresets()).toEqual([]);
      await expect(updatePreset(id, { label: "Taken" })).rejects.toThrow(/was deleted/);
      await deletePreset(id);
    });
    expect(await asOrg(grace, listPresets)).toMatchObject([{ id, label: "Sunday" }]);
  });
});

describeDb("church settings", () => {
  beforeEach(resetDatabase);

  it("renames the church, keeps its other settings, and refuses nonsense", async () => {
    const grace = await makeOrg("Grace");
    await asOrg(grace, async () => {
      await updateOrgSettings({ timezone: "Europe/London" });
      const renamed = await updateOrgSettings({ churchName: "Grace Chapel" });
      expect(renamed).toMatchObject({ churchName: "Grace Chapel", timezone: "Europe/London" });
      await expect(updateOrgSettings({ timezone: "Mars/Olympus" })).rejects.toThrow();
      expect((await getOrgSettingsView()).timezone).toBe("Europe/London");
    });
  });
});
