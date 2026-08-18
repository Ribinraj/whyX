import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Dialog } from "@/components/ui/dialog";

describe("accessible dialog", () => {
  it("labels the modal and closes on Escape", () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Assign a service professional" description="Choose an available professional.">
        <button type="button">Choose professional</button>
      </Dialog>,
    );

    const dialog = screen.getByRole("dialog", { name: "Assign a service professional" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByText("Choose an available professional.")).toBeVisible();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("keeps focus in the active field when controlled input rerenders recreate onClose", async () => {
    function ControlledDialog() {
      const [value, setValue] = useState("");
      return (
        <Dialog open onClose={() => undefined} title="Prepare quotation">
          <label htmlFor="scope">Scope</label>
          <input id="scope" value={value} onChange={(event) => setValue(event.target.value)} />
        </Dialog>
      );
    }

    render(<ControlledDialog />);
    const input = screen.getByLabelText("Scope");
    await waitFor(() => expect(input).toHaveFocus());

    fireEvent.change(input, { target: { value: "Repair frame" } });

    expect(input).toHaveFocus();
    expect(screen.getByRole("button", { name: "Close" })).not.toHaveFocus();
  });
});
