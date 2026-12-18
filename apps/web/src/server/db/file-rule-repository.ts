import type {
  Result,
  RuleRepository,
  RuleRepositoryHealth,
  RuleSnapshot,
  RuleVersionSummary,
} from "@lich-viet/calendar-engine";
import {
  buildPublishedRuleSnapshot,
  canonicalizeRuleVersionSummary,
  resolveDefaultCalendarDataDir,
  validateCalendarDataDirectory,
} from "./calendar-data-validator";

export class FileRuleRepository implements RuleRepository {
  private readonly dataDir: string;

  constructor(dataDir: string = resolveDefaultCalendarDataDir()) {
    this.dataDir = dataDir;
  }

  async getActivePublishedSnapshot(): Promise<Result<RuleSnapshot>> {
    const report = validateCalendarDataDirectory(this.dataDir);
    if (!report.ok || !report.activeVersion) {
      return {
        ok: false,
        code: "DATA_UNAVAILABLE",
        message: "Dữ liệu quy tắc lịch nguồn không hợp lệ hoặc chưa sẵn sàng.",
      };
    }

    const versionData = report.versions[report.activeVersion];
    if (!versionData || versionData.summary.status !== "published") {
      return {
        ok: false,
        code: "DATA_UNAVAILABLE",
        message: "Không tìm thấy phiên bản quy tắc lịch đang công bố hợp lệ.",
      };
    }

    return {
      ok: true,
      data: buildPublishedRuleSnapshot(versionData),
    };
  }

  async getSnapshotByVersion(version: string): Promise<Result<RuleSnapshot>> {
    const report = validateCalendarDataDirectory(this.dataDir, {
      allowDraftActiveVersion: true,
    });
    if (!report.ok) {
      return {
        ok: false,
        code: "DATA_UNAVAILABLE",
        message: "Dữ liệu quy tắc lịch nguồn không hợp lệ hoặc không khớp checksum.",
      };
    }

    const versionData = report.versions[version];
    if (!versionData || versionData.summary.status !== "published") {
      return {
        ok: false,
        code: "DATA_UNAVAILABLE",
        message: "Phiên bản quy tắc lịch yêu cầu không tồn tại hoặc chưa được công bố.",
      };
    }

    return {
      ok: true,
      data: buildPublishedRuleSnapshot(versionData),
    };
  }

  async listPublishedVersions(): Promise<Result<readonly RuleVersionSummary[]>> {
    const report = validateCalendarDataDirectory(this.dataDir, {
      allowDraftActiveVersion: true,
    });
    if (!report.ok || !report.manifest) {
      return {
        ok: false,
        code: "DATA_UNAVAILABLE",
        message: "Không thể đọc danh sách phiên bản quy tắc lịch đã công bố.",
      };
    }

    const published = report.manifest.versions
      .filter((v) => v.status === "published")
      .map(canonicalizeRuleVersionSummary)
      .sort((a, b) => {
        const pubA = a.publishedAt ?? "";
        const pubB = b.publishedAt ?? "";
        if (pubA !== pubB) {
          return pubA > pubB ? -1 : 1;
        }
        return a.version < b.version ? -1 : a.version > b.version ? 1 : 0;
      });

    return {
      ok: true,
      data: published,
    };
  }

  async healthCheck(): Promise<RuleRepositoryHealth> {
    const active = await this.getActivePublishedSnapshot();
    if (!active.ok) {
      return {
        ok: false,
        mode: "file",
        errorCode: active.code,
      };
    }
    return {
      ok: true,
      mode: "file",
      activeVersion: active.data.rulesVersion,
    };
  }
}
