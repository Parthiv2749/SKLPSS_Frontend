import React, { useMemo, useRef, useState, useEffect } from "react";
import { X, Plus } from "lucide-react";

export const MAX_SKILLS = 20;
const MIN_LEN = 2;
const MAX_LEN = 100;

// Same rules as the backend (Services/skills.py): split on , ; | or new line, tidy, drop duplicates.
export const parseSkills = (text) => {
  const out = [];
  String(text || "")
    .split(/[,;|\n\r]+/)
    .forEach((part) => {
      let name = part.replace(/\s+/g, " ").replace(/^[\s\-•*·"'“”‘’.]+|[\s\-•*·"'“”‘’.]+$/g, "");
      if (!name) return;
      if (name === name.toLowerCase()) {
        name = name
          .split(" ")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
      }
      if (name.length < MIN_LEN || name.length > MAX_LEN) return;
      out.push(name);
    });
  return out;
};

/**
 * Multi-select with search + "add new".
 *  - value:       array of skill names, e.g. ["Accounting", "Teaching"]
 *  - onChange:    (newArray) => void
 *  - suggestions: [{ Name, Count }] from /SkillList (most used first)
 * Type to search the existing skills, press Enter / click to pick one.
 * If nothing matches, "Add <text>" creates it (it is saved to the shared list when the person is saved).
 * Typing or pasting several skills separated by commas adds them all at once.
 */
const SkillsInput = ({ value = [], onChange, suggestions = [] }) => {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const selectedKeys = useMemo(() => new Set(value.map((v) => v.toLowerCase())), [value]);
  const query = text.trim().toLowerCase();

  const matches = useMemo(() => {
    return suggestions
      .filter((s) => !selectedKeys.has(String(s.Name).toLowerCase()))
      .filter((s) => !query || String(s.Name).toLowerCase().includes(query))
      .slice(0, 8);
  }, [suggestions, selectedKeys, query]);

  const exactExists =
    query &&
    (selectedKeys.has(query) || suggestions.some((s) => String(s.Name).toLowerCase() === query));
  const typedNames = parseSkills(text);
  const canAddTyped = typedNames.length > 0 && !(typedNames.length === 1 && exactExists);
  const full = value.length >= MAX_SKILLS;

  const addNames = (names) => {
    const next = [...value];
    const keys = new Set(next.map((v) => v.toLowerCase()));
    names.forEach((n) => {
      // reuse the spelling already in the shared list when it matches ignoring case
      const known = suggestions.find((s) => String(s.Name).toLowerCase() === n.toLowerCase());
      const finalName = known ? known.Name : n;
      if (!keys.has(finalName.toLowerCase()) && next.length < MAX_SKILLS) {
        keys.add(finalName.toLowerCase());
        next.push(finalName);
      }
    });
    onChange(next);
    setText("");
  };

  const removeAt = (i) => onChange(value.filter((_, idx) => idx !== i));

  const onKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      if (!text.trim()) return;
      // Enter on a single partial word picks the first match; commas/anything else adds what was typed
      if (e.key === "Enter" && typedNames.length === 1 && !exactExists && matches.length > 0) {
        addNames([matches[0].Name]);
      } else {
        addNames(typedNames);
      }
    } else if (e.key === "Backspace" && !text && value.length) {
      removeAt(value.length - 1);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const onPaste = (e) => {
    const pasted = e.clipboardData.getData("text");
    if (/[,;|\n\r]/.test(pasted)) {
      e.preventDefault();
      addNames(parseSkills(pasted));
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <div
        className="w-full bg-[#FDF8F3]/50 border border-gray-300 focus-within:border-[#F48F0F] focus-within:ring-2 focus-within:ring-[#F48F0F]/20 rounded-xl px-2 py-1.5 flex flex-wrap gap-1.5 items-center transition"
      >
        {value.map((skill, i) => (
          <span
            key={skill}
            className="inline-flex items-center gap-1 bg-orange-100 text-[#B86A00] text-xs font-semibold rounded-full pl-2.5 pr-1.5 py-1"
          >
            {skill}
            <button
              type="button"
              onClick={() => removeAt(i)}
              className="hover:bg-orange-200 rounded-full p-0.5 cursor-pointer"
              aria-label={`Remove ${skill}`}
            >
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={text}
          disabled={full}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          maxLength={400}
          placeholder={full ? `Maximum ${MAX_SKILLS} skills` : value.length ? "Add another..." : "Search or type a skill, e.g. Accounting"}
          className="flex-1 min-w-[160px] bg-transparent outline-none text-sm px-1 py-1"
        />
      </div>

      {open && !full && (matches.length > 0 || canAddTyped) && (
        <ul className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-56 overflow-y-auto py-1">
          {matches.map((s) => (
            <li key={s.Id ?? s.Name}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => addNames([s.Name])}
                className="w-full text-left px-3 py-1.5 text-sm hover:bg-orange-50 flex justify-between items-center cursor-pointer"
              >
                <span>{s.Name}</span>
                {s.Count > 0 && <span className="text-xs text-gray-400">{s.Count}</span>}
              </button>
            </li>
          ))}
          {canAddTyped && (
            <li>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => addNames(typedNames)}
                className="w-full text-left px-3 py-1.5 text-sm text-[#F48F0F] font-semibold hover:bg-orange-50 flex items-center gap-1.5 border-t border-gray-100 cursor-pointer"
              >
                <Plus size={14} />
                {typedNames.length > 1 ? `Add ${typedNames.length} skills: ${typedNames.join(", ")}` : `Add "${typedNames[0]}" as a new skill`}
              </button>
            </li>
          )}
        </ul>
      )}
      <p className="text-[11px] text-gray-500 mt-1">
        Pick from the list or type a new one. Separate several skills with a comma.
      </p>
    </div>
  );
};

export default SkillsInput;
