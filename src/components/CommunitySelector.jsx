export default function CommunitySelector({ communities, selectedId, onSelect }) {
  return (
    <div className="selector" role="group" aria-label="Choose a community">
      {communities.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={c.id === selectedId}
          onClick={() => onSelect(c.id)}
        >
          {c.name}
        </button>
      ))}
    </div>
  );
}
