import { DataTypes, Sequelize } from "sequelize";

export function createUnavailableStore() {
  const unavailable = async () => {
    throw new Error("depozitul de notițe nu este implementat");
  };
  return {
    initialize: unavailable,
    list: unavailable,
    findById: unavailable,
    create: unavailable,
    update: unavailable,
    remove: unavailable,
    close: async () => {},
  };
}

const publicFields = ["title", "body", "archived"];

function toPlainNote(note) {
  return note ? note.get({ plain: true }) : null;
}

function normalizeTitle(title) {
  return typeof title === "string" ? title.trim() : title;
}

function normalizeValues(values) {
  return {
    ...values,
    title: normalizeTitle(values.title),
  };
}

export function createNoteStore({ storage, logging = false }) {
  const sequelize = new Sequelize({
    dialect: "sqlite",
    storage,
    logging,
  });
  const Note = sequelize.define("Note", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notBlank(value) {
          if (typeof value !== "string" || value.trim() === "") {
            throw new Error("title nu poate fi gol");
          }
        },
      },
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: "",
    },
    archived: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  });

  return {
    Note,

    async initialize({ reset = false, seed = [] }) {
      await sequelize.sync({ force: reset });
      if (reset || (await Note.count()) === 0) {
        await Note.bulkCreate(seed.map(normalizeValues));
      }
    },

    async list() {
      const notes = await Note.findAll({ order: [["id", "ASC"]] });
      return notes.map(toPlainNote);
    },

    async findById(id) {
      return toPlainNote(await Note.findByPk(id));
    },

    async create({ title, body = "", archived = false }) {
      const note = await Note.create(normalizeValues({ title, body, archived }));
      return toPlainNote(note);
    },

    async update(id, changes) {
      const note = await Note.findByPk(id);
      if (!note) return null;

      const values = {};
      for (const field of publicFields) {
        if (Object.hasOwn(changes, field)) {
          values[field] = changes[field];
        }
      }
      if (Object.hasOwn(values, "title")) {
        values.title = normalizeTitle(values.title);
      }

      await note.update(values);
      return toPlainNote(note);
    },

    async remove(id) {
      return (await Note.destroy({ where: { id } })) === 1;
    },

    async close() {
      await sequelize.close();
    },
  };
}
