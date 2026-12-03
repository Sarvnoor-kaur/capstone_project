export const removeLegacyConsentStudentIndex = async (collection) => {
  const indexes = await collection.indexes();
  const legacyIndex = indexes.find(
    (index) =>
      index.unique === true &&
      Object.keys(index.key).length === 1 &&
      index.key.student === 1
  );

  if (!legacyIndex) {
    return null;
  }

  try {
    await collection.dropIndex(legacyIndex.name);
    return legacyIndex.name;
  } catch (error) {
    if (error.code === 27) {
      return null;
    }
    throw error;
  }
};
