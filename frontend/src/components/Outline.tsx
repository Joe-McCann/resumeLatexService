import { useState } from "react";
import { definitions, type Kind, type Section } from "../model";
import { Check, Move } from "./Controls";

interface Props {
  sections: Section[];
  active: Kind;
  select: (id: Kind) => void;
  toggle: (index: number) => void;
  move: (from: number, to: number) => void;
}
export function Outline({ sections, active, select, toggle, move }: Props) {
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  function clear() {
    setDrag(null);
    setOver(null);
  }
  return (
    <aside>
      <div className="bar">
        Sections{" "}
        <small>
          {sections.filter((s) => s.included).length} of {sections.length}{" "}
          included
        </small>
      </div>
      <nav aria-label="Resume sections">
        {sections.map(({ id, included }, index) => {
          const label = definitions[id][0];
          return (
            <div
              key={id}
              className={
                "section-row " +
                (active === id ? "active " : "") +
                (over === index
                  ? index > (drag ?? 0)
                    ? "below"
                    : "above"
                  : "")
              }
              onDragOver={(e) => {
                if (drag !== null) {
                  e.preventDefault();
                  setOver(index);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (drag !== null) move(drag, index);
                clear();
              }}
            >
              <span
                title="Drag to reorder"
                className="grip"
                draggable
                onDragStart={(e) => {
                  setDrag(index);
                  e.dataTransfer.setData("text/plain", id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragEnd={clear}
              >
                ⠿
              </span>
              <Check
                label={label}
                value={included}
                onChange={() => toggle(index)}
              />
              <button
                className="section-name"
                aria-current={active === id ? "true" : undefined}
                onClick={() => select(id)}
              >
                {label}
              </button>
              <Move
                label={label}
                index={index}
                count={sections.length}
                move={(to) => move(index, to)}
              />
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
