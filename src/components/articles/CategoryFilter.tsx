import { Button } from "@/components/ui/button";
import { useCategories } from "@/hooks/useCategories";
import { Folder } from "lucide-react";

interface CategoryFilterProps {
  selected: string | null;
  onSelect: (slug: string | null) => void;
}

export function CategoryFilter({ selected, onSelect }: CategoryFilterProps) {
  const { data: categories } = useCategories();

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant={selected === null ? "default" : "outline"}
        size="sm"
        onClick={() => onSelect(null)}
        className="gap-1.5"
      >
        <Folder className="h-3.5 w-3.5" />
        All
      </Button>
      {categories?.map((cat) => (
        <Button
          key={cat.id}
          variant={selected === cat.slug ? "default" : "outline"}
          size="sm"
          onClick={() => onSelect(cat.slug)}
        >
          {cat.name}
        </Button>
      ))}
    </div>
  );
}
