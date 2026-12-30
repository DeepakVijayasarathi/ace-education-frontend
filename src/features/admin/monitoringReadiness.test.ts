import { describe, expect, it } from "vitest";
import { MONITORING_SUMMARY } from "@/data/monitoring";
import type { MonitoringSummary } from "@/types";
import { buildReadinessChecks, recordsClasses } from "./RecordingPipelinePanel";

const oneServer: MonitoringSummary = {
  ...MONITORING_SUMMARY,
  apiHealthy: true,
  databaseHealthy: true,
  activeAlerts: [],
  burstWorkerUsage: null,
  recordingPipeline: null,
  servers: [{ ...MONITORING_SUMMARY.servers[0], name: "ACE server", reachable: true, isOnDemand: false, recorderStatus: null, liveCalls: null }],
};

describe("monitoring readiness", () => {
  it("says nothing about recorders when there are none, and is all ok", () => {
    expect(recordsClasses(oneServer)).toBe(false);
    const checks = buildReadinessChecks(oneServer);
    expect(checks.map((c) => c.label)).toEqual(["Servers online", "API and database", "Active alerts"]);
    expect(checks.every((c) => c.state === "ok")).toBe(true);
  });

  it("still fails when the only server is down", () => {
    const down = { ...oneServer, servers: [{ ...oneServer.servers[0], reachable: false }] };
    expect(buildReadinessChecks(down)[0].state).toBe("fail");
  });

  it("keeps the recording checks where recorders exist", () => {
    expect(buildReadinessChecks(MONITORING_SUMMARY).map((c) => c.label)).toContain("Recorders ready");
  });
});
