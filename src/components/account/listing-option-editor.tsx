"use client";

import { useState } from "react";
import type { Choice, OptionRules } from "@/lib/commerce";

const choices = ["size", "finish", "material", "colour"] as const;
const choice = (id: string): Choice => ({
  id,
  label: "",
  hi: "",
  minor: 0,
  days: 0,
});
const group = (id: string): OptionRules["groups"][number] => ({
  id,
  label: "",
  hi: "",
  options: [choice("choice-1"), choice("choice-2")],
});

export function ListingOptionEditor({
  approved,
}: {
  approved?: OptionRules | null;
}) {
  const [editing, setEditing] = useState(!approved);
  const [rules, setRules] = useState<OptionRules>(
    approved ?? { baseDays: 7, groups: [group("size")], excluded: [] },
  );

  function updateGroup(
    id: string,
    update: (
      item: OptionRules["groups"][number],
    ) => OptionRules["groups"][number],
  ) {
    setRules((current) => ({
      ...current,
      groups: current.groups.map((item) =>
        item.id === id ? update(item) : item,
      ),
    }));
  }
  function updateChoice(id: string, option: string, value: Partial<Choice>) {
    updateGroup(id, (current) => ({
      ...current,
      options: current.options.map((entry) =>
        entry.id === option ? { ...entry, ...value } : entry,
      ),
    }));
  }

  return (
    <div className="listing-configuration-editor">
      {approved && (
        <label>
          <input
            type="checkbox"
            checked={editing}
            onChange={(event) => setEditing(event.currentTarget.checked)}
          />{" "}
          Revise approved configuration choices
        </label>
      )}
      {editing && (
        <>
          <input type="hidden" name="rules" value={JSON.stringify(rules)} />
          <p>
            Set what buyers can choose, any price adjustments, and how choices
            affect making time.
          </p>
          <label>
            Base making days{" "}
            <input
              type="number"
              min={1}
              max={365}
              required
              value={rules.baseDays || ""}
              onChange={(event) =>
                setRules({
                  ...rules,
                  baseDays: event.currentTarget.valueAsNumber,
                })
              }
            />
          </label>
          {rules.groups.map((item, index) => (
            <fieldset key={item.id}>
              <legend>Choice group {index + 1}</legend>
              <div className="work-grid">
                <label>
                  Group label{" "}
                  <input
                    required
                    maxLength={100}
                    value={item.label}
                    placeholder="Size"
                    onChange={(event) =>
                      updateGroup(item.id, (current) => ({
                        ...current,
                        label: event.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Group label in Hindi{" "}
                  <input
                    required
                    maxLength={100}
                    value={item.hi}
                    placeholder="आकार"
                    onChange={(event) =>
                      updateGroup(item.id, (current) => ({
                        ...current,
                        hi: event.target.value,
                      }))
                    }
                  />
                </label>
              </div>
              {item.options.map((option, number) => (
                <fieldset key={option.id}>
                  <legend>Choice {number + 1}</legend>
                  <div className="work-grid">
                    <label>
                      Choice label{" "}
                      <input
                        required
                        maxLength={100}
                        value={option.label}
                        onChange={(event) =>
                          updateChoice(item.id, option.id, {
                            label: event.target.value,
                          })
                        }
                      />
                    </label>
                    <label>
                      Choice label in Hindi{" "}
                      <input
                        required
                        maxLength={100}
                        value={option.hi}
                        onChange={(event) =>
                          updateChoice(item.id, option.id, {
                            hi: event.target.value,
                          })
                        }
                      />
                    </label>
                    <label>
                      Price adjustment in INR{" "}
                      <input
                        type="number"
                        required
                        min={-100000}
                        max={100000}
                        step="0.01"
                        value={
                          Number.isFinite(option.minor)
                            ? option.minor / 100
                            : ""
                        }
                        onChange={(event) =>
                          updateChoice(item.id, option.id, {
                            minor: Math.round(
                              event.currentTarget.valueAsNumber * 100,
                            ),
                          })
                        }
                      />
                    </label>
                    <label>
                      Additional making days{" "}
                      <input
                        type="number"
                        required
                        min={0}
                        max={180}
                        value={Number.isFinite(option.days) ? option.days : ""}
                        onChange={(event) =>
                          updateChoice(item.id, option.id, {
                            days: event.currentTarget.valueAsNumber,
                          })
                        }
                      />
                    </label>
                  </div>
                  {item.options.length > 2 && (
                    <button
                      type="button"
                      className="work-quiet"
                      onClick={() => {
                        updateGroup(item.id, (current) => ({
                          ...current,
                          options: current.options.filter(
                            (entry) => entry.id !== option.id,
                          ),
                        }));
                        setRules((current) => ({
                          ...current,
                          excluded: current.excluded.filter(
                            (pair) => pair[item.id] !== option.id,
                          ),
                        }));
                      }}
                    >
                      Remove choice {number + 1}
                    </button>
                  )}
                </fieldset>
              ))}
              {item.options.length < 5 && (
                <button
                  type="button"
                  className="work-quiet"
                  onClick={() => {
                    const next = Array.from(
                      { length: 6 },
                      (_, i) => "choice-" + (i + 1),
                    ).find(
                      (id) => !item.options.some((option) => option.id === id),
                    )!;
                    updateGroup(item.id, (current) => ({
                      ...current,
                      options: [...current.options, choice(next)],
                    }));
                  }}
                >
                  Add choice
                </button>
              )}
              {rules.groups.length > 1 && (
                <button
                  type="button"
                  className="work-quiet"
                  onClick={() =>
                    setRules({
                      ...rules,
                      groups: rules.groups.filter(
                        (entry) => entry.id !== item.id,
                      ),
                      excluded: rules.excluded.filter((pair) => !pair[item.id]),
                    })
                  }
                >
                  Remove group {index + 1}
                </button>
              )}
            </fieldset>
          ))}
          {rules.groups.length < 4 && (
            <button
              type="button"
              className="work-quiet"
              onClick={() => {
                const next = choices.find(
                  (id) => !rules.groups.some((item) => item.id === id),
                )!;
                setRules({ ...rules, groups: [...rules.groups, group(next)] });
              }}
            >
              Add choice group
            </button>
          )}
          {rules.excluded.map((pair, index) => (
            <fieldset key={index}>
              <legend>Unavailable combination {index + 1}</legend>
              {rules.groups.map((item) => (
                <label key={item.id}>
                  {item.label || item.id}
                  <select
                    value={pair[item.id] ?? ""}
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      const updated = { ...pair };
                      if (value) updated[item.id] = value;
                      else delete updated[item.id];
                      setRules({
                        ...rules,
                        excluded: rules.excluded.map((entry, i) =>
                          i === index ? updated : entry,
                        ),
                      });
                    }}
                  >
                    <option value="">Any choice</option>
                    {item.options.map((option, number) => (
                      <option key={option.id} value={option.id}>
                        {option.label || "Choice " + (number + 1)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <button
                type="button"
                className="work-quiet"
                onClick={() =>
                  setRules({
                    ...rules,
                    excluded: rules.excluded.filter((_, i) => i !== index),
                  })
                }
              >
                Remove unavailable combination
              </button>
            </fieldset>
          ))}
          {rules.excluded.length < 16 && (
            <button
              type="button"
              className="work-quiet"
              onClick={() =>
                setRules({ ...rules, excluded: [...rules.excluded, {}] })
              }
            >
              Add unavailable combination
            </button>
          )}
        </>
      )}
    </div>
  );
}
