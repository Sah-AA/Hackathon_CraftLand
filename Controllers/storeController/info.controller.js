const About = (req,res)=>{
  res.render("store/about", {
    title: "About Us",
    currentPage: "about", 
    isLoggedIn: req.user ? true : false,  
})
}

module.exports = {
  About,
}