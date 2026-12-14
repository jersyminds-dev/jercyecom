"use client";

import { useEffect, useState } from "react";
import { Archive, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatINR } from "@/lib/store";
import type { Customer } from "@/lib/types";

function getErrorMessage(body: unknown, fallback: string): string {
  return typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
    ? body.error
    : fallback;
}

export function CustomerManagement({ customers }: { customers: Customer[] }) {
  const [archivedEmails, setArchivedEmails] = useState<string[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [workingEmail, setWorkingEmail] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/customers", { cache: "no-store" })
      .then(async (response) => {
        let body: unknown;
        try {
          body = await response.json();
        } catch {
          throw new Error("The customer archive service returned an invalid response.");
        }
        if (!response.ok)
          throw new Error(getErrorMessage(body, "Could not load customer archive."));
        if (
          typeof body !== "object" ||
          body === null ||
          !("archivedEmails" in body) ||
          !Array.isArray(body.archivedEmails) ||
          !body.archivedEmails.every((email) => typeof email === "string")
        ) {
          throw new Error("The customer archive service returned invalid data.");
        }
        return body.archivedEmails;
      })
      .then((emails: string[]) => {
        if (!cancelled) setArchivedEmails(emails.map((email) => email.toLowerCase()));
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "Could not load customer archive.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function setCustomerArchived(customer: Customer, archive: boolean) {
    const email = customer.email.trim().toLowerCase();
    if (
      archive &&
      !window.confirm(
        `Archive ${customer.name} from this list? Their orders and customer details will be kept.`,
      )
    ) {
      return;
    }

    setWorkingEmail(email);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/customers/${encodeURIComponent(email)}`, {
        method: archive ? "DELETE" : "PATCH",
      });
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new Error("The customer archive service returned an invalid response.");
      }
      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            body,
            archive ? "Could not archive customer." : "Could not restore customer.",
          ),
        );
      }
      setArchivedEmails((current) =>
        archive
          ? Array.from(new Set([...current, email]))
          : current.filter((archivedEmail) => archivedEmail !== email),
      );
      setNotice(
        archive ? "Customer archived. Their order history was kept." : "Customer restored.",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update customer.");
    } finally {
      setWorkingEmail(null);
    }
  }

  const visibleCustomers = customers.filter(
    (customer) => archivedEmails.includes(customer.email.trim().toLowerCase()) === showArchived,
  );
  const archivedCustomerCount = customers.filter((customer) =>
    archivedEmails.includes(customer.email.trim().toLowerCase()),
  ).length;

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Customers</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Archive customers from this list without removing their orders.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setShowArchived((current) => !current)}
        >
          {showArchived ? "Show active" : `Show archived (${archivedCustomerCount})`}
        </Button>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}
      {loading ? (
        <p className="mt-4 text-sm text-muted-foreground">Loading customer options…</p>
      ) : visibleCustomers.length ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-3">Customer</th>
                <th>Contact</th>
                <th>Orders</th>
                <th>Last order</th>
                <th className="text-right">Spend</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleCustomers.map((customer) => (
                <tr key={customer.id} className="border-b border-border/70">
                  <td className="py-3 font-semibold">{customer.name}</td>
                  <td>
                    {customer.email}
                    <br />
                    {customer.phone}
                  </td>
                  <td>{customer.orderCount}</td>
                  <td>{formatDateTime(customer.lastOrderAt)}</td>
                  <td className="price text-right">{formatINR(customer.totalSpent)}</td>
                  <td className="text-right">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={workingEmail === customer.email.trim().toLowerCase()}
                      onClick={() => void setCustomerArchived(customer, !showArchived)}
                      title="Remove from this list without deleting customer or order data"
                    >
                      {showArchived ? (
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Archive className="h-4 w-4" aria-hidden="true" />
                      )}
                      {showArchived ? "Restore" : "Archive"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          {showArchived ? "No archived customers." : "No customers yet."}
        </p>
      )}
    </section>
  );
}
