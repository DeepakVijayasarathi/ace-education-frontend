import { fireEvent, render } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { DataTable, type DataTableColumn } from "./DataTable";

interface Row {
  id: string;
  name: string;
}

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

const name: DataTableColumn<Row> = { key: "name", header: "Name", render: (r) => r.name };
const rows = [{ id: "1", name: "Aarav" }];

function setup(last: DataTableColumn<Row>) {
  const onRowClick = vi.fn();
  const { container } = render(<DataTable data={rows} columns={[name, last]} rowKey={(r) => r.id} onRowClick={onRowClick} />);
  return { onRowClick, cells: container.querySelectorAll("tbody td") };
}

describe("DataTable actions column", () => {
  it.each(["", "Actions"])("pins a last column headed %j", (header) => {
    const { onRowClick, cells } = setup({ key: "actions", header, render: () => <span>Edit</span> });
    expect(cells[1]).toHaveClass("dt-actions");
    expect(cells[0]).not.toHaveClass("dt-actions");
    fireEvent.click(cells[0]);
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);
  });

  it("leaves an ordinary last column alone", () => {
    const { cells } = setup({ key: "city", header: "City", render: () => "Indore" });
    expect(cells[1]).not.toHaveClass("dt-actions");
  });
});
