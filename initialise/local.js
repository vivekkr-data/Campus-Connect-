module.exports = async function startLocalMongo() {
  require("fs").mkdirSync(".db", { recursive: true });
  return require("mongodb-memory-server-core").MongoMemoryServer.create({
    instance: {
      dbPath: require("path").resolve(".db"),
      storageEngine: "wiredTiger",
    },
  });
};
