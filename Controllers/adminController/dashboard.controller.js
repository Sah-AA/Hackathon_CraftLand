
const DashboardController = (req, res) => {
  res.render("admin/Dashboard", {
    title: "Dashboard",
    subtitle: "Welcome back, Admin",
    currentPage: "dashboard",
  });
};

module.exports = DashboardController;
