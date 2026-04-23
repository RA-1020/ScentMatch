interface NoteTagProps {
  name: string;
  layer: "top" | "middle" | "base";
}

const layerStyles = {
  top: "bg-plum-200 text-plum-900",
  middle: "bg-plum-400 text-plum-50",
  base: "bg-plum-700 text-plum-50",
};

export function NoteTag({ name, layer }: NoteTagProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3.5 py-1.5 font-sans text-xs font-medium cursor-default transition-all duration-200 hover:ring-1 hover:ring-gold-400 ${layerStyles[layer]}`}
      style={{ transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)" }}
    >
      {name}
    </span>
  );
}
