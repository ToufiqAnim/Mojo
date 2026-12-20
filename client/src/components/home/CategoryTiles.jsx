import { Link } from "react-router-dom";
import {
  ArrowRight,
  CupSoda,
  Cookie,
  Milk,
  Wheat,
  Package,
} from "lucide-react";
import { useCachedCategories } from "@/hooks/useCachedCategories";

const ICONS = {
  "drinks-beverages": CupSoda,
  "snacks-and-biscuits": Cookie,
  dairy: Milk,
  "agro-and-grocery": Wheat,
};

/** "Shop by category" — one tile per category that has products; each opens the shop filtered to it. */
const CategoryTiles = () => {
  const { categories: all } = useCachedCategories();

  // `products` is the number of products in the category; skip empty ones until they are stocked
  const categories = all.filter((c) => c.products > 0);
  if (categories.length === 0) return null;

  return (
    <section className="bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-4">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-mojo-gray-900">
            Shop by category
          </h2>
          <p className="mt-2 text-mojo-gray-500">
            Everything is sold by the carton. Pick a category to see the range.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3 sm:gap-6">
          {categories.map((category) => {
            const Icon = ICONS[category.slug] || Package;
            return (
              <Link
                key={category._id}
                to={`/shop?category=${category._id}`}
                className="group flex w-[calc(50%-0.375rem)] flex-col items-center text-center gap-2 sm:gap-3 rounded-2xl sm:w-[calc(50%-0.75rem)] lg:w-[calc(25%-1.125rem)] border border-mojo-gray-100  p-4 sm:p-6 transition-all duration-300 hover:-translate-y-1 hover:border-mojo-gray-300 hover:bg-white hover:shadow-xl bg-gray-100 "
              >
                <span className="flex h-11 w-11 sm:h-14 sm:w-14 items-center justify-center rounded-xl sm:rounded-2xl bg-mojo-gray-900/5 text-mojo-gray-800 transition-colors group-hover:bg-mojo-gray-900 group-hover:text-white">
                  <Icon className="h-5 w-5 sm:h-7 sm:w-7" />
                </span>
                <span className="text-sm sm:text-base font-semibold text-mojo-gray-900 leading-snug">
                  {category.name}
                </span>
                <span className="text-xs sm:text-sm text-mojo-gray-500">
                  {category.products} product
                  {category.products === 1 ? "" : "s"}
                </span>
                <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-mojo-gray-900 ">
                  Browse{" "}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CategoryTiles;
