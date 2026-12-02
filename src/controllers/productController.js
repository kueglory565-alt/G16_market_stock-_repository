function productController(service) {
  function list(req, res) {
    const lowOnly = req.query.low === "true";
    res.json(service.list({ lowOnly }));
  }

  function get(req, res) {
    res.json(service.get(Number(req.params.id)));
  }

  function create(req, res) {
    res.status(201).json(service.create(req.body));
  }

  function patch(req, res) {
    res.json(service.update(Number(req.params.id), req.body));
  }

  return { list, get, create, patch };
}

module.exports = { productController };
