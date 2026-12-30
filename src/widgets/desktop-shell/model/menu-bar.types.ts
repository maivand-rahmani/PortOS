export type MenuBarItem =
  | { kind: "separator"; id: string }
  | {
      kind?: "action";
      id: string;
      label: string;
      disabled?: boolean;
      checked?: boolean;
      onSelect: () => void;
    };

export type MenuBarMenu = {
  id: string;
  label: string;
  items: MenuBarItem[];
};
