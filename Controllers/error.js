
exports.pageNotFound = (req, res, next) => {
  try {
    res.status(404).render('error', {  // Changed from 'errors' to 'error'
      pageTitle: 'Page Not Found',
      message: 'The page you are looking for does not exist.',
      status: 404,
      currentPage: 'error',
      product: '',
      error: false,
      errorStack: false,
      isLoggedIn: req.user ? true : false,
      user: req.user
    });
  } catch (err) {
    console.log("error occurred", err);
  }
};