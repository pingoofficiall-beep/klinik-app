module.exports = (req, res, next) =>
  req.headers["x-internal-key"] === process.env.INTERNAL_KEY
    ? next()
    : res.status(403).json({ message: "Hanya untuk komunikasi antar service" });
