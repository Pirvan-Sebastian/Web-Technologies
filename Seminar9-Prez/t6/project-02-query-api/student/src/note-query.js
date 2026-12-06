import { Op, fn, col, where } from "sequelize";

export class QueryValidationError extends Error {
  constructor(parameter) {
    super(`Parametru de interogare invalid: ${parameter}`);
    this.name = "QueryValidationError";
    this.code = "invalid_query";
  }
}

export function buildNoteQuery(query = {}) {
  if (query === null || typeof query !== "object" || Array.isArray(query)) {
    throw new QueryValidationError("unknown");
  }

  const allowed = new Set(["owner", "archived", "search", "sort", "fields"]);
  for (const parameter of Object.keys(query)) {
    if (!allowed.has(parameter)) {
      throw new QueryValidationError(parameter);
    }
  }

  const options = {
    order: [["updatedAt", "DESC"], ["id", "ASC"]],
  };
  const conditions = [];

  if (Object.hasOwn(query, "owner")) {
    if (typeof query.owner !== "string" || query.owner.trim() === "") {
      throw new QueryValidationError("owner");
    }
    conditions.push({ owner: query.owner.trim() });
  }

  if (Object.hasOwn(query, "archived")) {
    if (query.archived !== "true" && query.archived !== "false") {
      throw new QueryValidationError("archived");
    }
    conditions.push({ archived: query.archived === "true" });
  }

  if (Object.hasOwn(query, "search")) {
    if (typeof query.search !== "string" || query.search.trim() === "") {
      throw new QueryValidationError("search");
    }
    conditions.push(
      where(fn("instr", fn("LOWER", col("title")), query.search.trim().toLowerCase()), {
        [Op.gt]: 0,
      }),
    );
  }

  if (conditions.length > 0) {
    options.where = { [Op.and]: conditions };
  }

  if (Object.hasOwn(query, "sort")) {
    const sortModes = {
      updated_desc: ["updatedAt", "DESC"],
      updated_asc: ["updatedAt", "ASC"],
      title_asc: ["title", "ASC"],
    };
    if (typeof query.sort !== "string" || !Object.hasOwn(sortModes, query.sort)) {
      throw new QueryValidationError("sort");
    }
    options.order = [sortModes[query.sort], ["id", "ASC"]];
  }

  if (Object.hasOwn(query, "fields")) {
    if (typeof query.fields !== "string") {
      throw new QueryValidationError("fields");
    }

    const allowedFields = new Set(["title", "owner", "archived", "updatedAt"]);
    const fields = query.fields.split(",").map((field) => field.trim());
    const attributes = ["id"];

    for (const field of fields) {
      if (
        field === "" ||
        !allowedFields.has(field) ||
        attributes.includes(field)
      ) {
        throw new QueryValidationError("fields");
      }
      attributes.push(field);
    }
    options.attributes = attributes;
  }

  return options;
}
