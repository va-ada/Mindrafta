module.exports = async () => {
  const mongo = global.__MONGO_INSTANCE;
  if (mongo) await mongo.stop();
};
