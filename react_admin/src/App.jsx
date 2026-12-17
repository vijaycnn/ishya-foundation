import React, { useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import "./scss/main.scss";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./routes/ProtectedRoute";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Forgot from "./pages/ForgotPassword";
import UpdatePassword from "./pages/UpdatePassword";

import Testimonials from "./pages/master/Testimonial";
import AddTestimonial from "./pages/master/AddTestimonial";
import EditTestimonial from "./pages/master/EditTestimonial";

import Programs from "./pages/master/Program";
import AddProgram from "./pages/master/AddProgram";
import EditProgram from "./pages/master/EditProgram";

import LearningPages from "./pages/master/LearningPages";
import AddLearningPage from "./pages/master/AddLearningPage";
import EditLearningPage from "./pages/master/EditLearningPage";

import Blog from "./pages/master/Blogs";
import AddBlog from "./pages/master/AddBlog";
import EditBlog from "./pages/master/EditBlog";
import News from "./pages/master/News";
import AddNews from "./pages/master/AddNews";
import EditNews from "./pages/master/EditNews";
import NewsLetters from "./pages/master/NewsLetters";
import AddNewsLetters from "./pages/master/AddNewsLetters";
import EditNewsLetters from "./pages/master/EditNewsLetters";

import Gallery from "./pages/master/Gallery";
import PartnerLogo from "./pages/master/PartnerLogo";
import Homepage from "./pages/Homepage";
import Aboutpage from "./pages/Aboutpage";
import Contactpage from "./pages/Contactpage";
import Donatepage from "./pages/Donatepage";
import Partnershippage from "./pages/Partnershippage";

////////////////
import Participate from "./pages/Participate";
import ContactUsers from "./pages/ContactUsers";
import SubscribeUsers from "./pages/SubscribeUsers";
import JoinUsUsers from "./pages/JoinUsUsers";
import Faqs from "./pages/master/Faq";
import AddFaq from "./pages/master/AddFaq";
import EditFaq from "./pages/master/EditFaq";
import FaqCategory from "./pages/master/FaqCategory";
import AddFaqCategory from "./pages/master/AddFaqCategory";
import EditFaqCategory from "./pages/master/EditFaqCategory";


import Banner from "./pages/master/Banner";
import AddBanner from "./pages/master/AddBanner";
import EditBanner from "./pages/master/EditBanner";

import Slides from "./pages/master/Slide";
import AddSlide from "./pages/master/AddSlide";
import EditSlide from "./pages/master/EditSlide";
import Artistusp from "./pages/master/Artistusp";
import Bootcamp from "./pages/master/Bootcamp";
import Guideline from "./pages/master/Guideline";

const adminAlias = import.meta.env.VITE_API_ADMIN_ALIAS;

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [azureUser, setAzureUser] = useState(true);

  const handleAuthStateChange = (isAuth, user) => {
    setIsAuthenticated(isAuth);
    if (isAuth && user) {
      setAzureUser(user);
    } else {
      setAzureUser(null);
    }
  };
  return (
    <>
      <Router>
        <Routes>
          <Route
            path={adminAlias}
            element={
              <Login
                setIsAuthenticated={setIsAuthenticated}
                onAuthStateChange={handleAuthStateChange}
              />
            }
          />
          <Route
            path="/forgot-password"
            element={
              <Forgot/>
            }
          />
          <Route
            path={`${adminAlias}/forgot-password-update/:id`}
            element={
              <UpdatePassword />
            }
          />
          <Route
            path={`${adminAlias}/dashboard`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path={`${adminAlias}/homepage`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Homepage />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/aboutpage`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Aboutpage />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/contactpage`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Contactpage />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/donatepage`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Donatepage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path={`${adminAlias}/partnershippage`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Partnershippage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path={`${adminAlias}/programs`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Programs />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/addProgram`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <AddProgram />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/editProgram/:id`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <EditProgram />
                </Layout>
              </ProtectedRoute>
            }
          /> 

          <Route
            path={`${adminAlias}/testimonials`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Testimonials />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/addTestimonial`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <AddTestimonial />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/editTestimonial/:id`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <EditTestimonial />
                </Layout>
              </ProtectedRoute>
            }
          /> 
          <Route
            path={`${adminAlias}/learningpages`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <LearningPages />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/addLearningPage`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <AddLearningPage />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/editLearningPage/:id`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <EditLearningPage />
                </Layout>
              </ProtectedRoute>
            }
          /> 
          
          <Route
            path={`${adminAlias}/blogs`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Blog />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/addBlog`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <AddBlog />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/editBlog/:id`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <EditBlog />
                </Layout>
              </ProtectedRoute>
            }
          /> 
          
          <Route
            path={`${adminAlias}/news`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <News />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/addNews`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <AddNews />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/editNews/:id`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <EditNews />
                </Layout>
              </ProtectedRoute>
            }
          /> 
          <Route
            path={`${adminAlias}/newsletters`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <NewsLetters />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/addNewsLetter`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <AddNewsLetters />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/editNewsLetter/:id`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <EditNewsLetters />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path={`${adminAlias}/galleries`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Gallery />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/partners`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <PartnerLogo />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path={`${adminAlias}/faqs`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Faqs />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/addFaq`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <AddFaq />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/editFaq/:id`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <EditFaq />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/slides`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Slides />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/addSlide`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <AddSlide />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/editSlide/:id`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <EditSlide />
                </Layout>
              </ProtectedRoute>
            }
          />


          <Route
            path={`${adminAlias}/contactUsers`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <ContactUsers />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path={`${adminAlias}/subscribeUsers`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <SubscribeUsers />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path={`${adminAlias}/joinUsUsers`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <JoinUsUsers />
                </Layout>
              </ProtectedRoute>
            }
          />

          /////////////Not in use /////////////////
          <Route
            path={`${adminAlias}/participant`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Participate />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path={`${adminAlias}/banner`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Banner />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/addBanner`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <AddBanner />
                </Layout>
              </ProtectedRoute>
            }
          /> 
          <Route
            path={`${adminAlias}/editBanner/:id`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <EditBanner />
                </Layout>
              </ProtectedRoute>
            }
          />  
          <Route
            path={`${adminAlias}/artistusp`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Artistusp />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/bootcamp`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Bootcamp />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/guideline`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <Guideline />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/category`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <FaqCategory />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/addCategory`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <AddFaqCategory />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path={`${adminAlias}/editCategory/:id`}
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <Layout setIsAuthenticated={setIsAuthenticated}>
                  <EditFaqCategory />
                </Layout>
              </ProtectedRoute>
            }
          />

          

          {/* <Route path="*" element={<Navigate to="/admin" />} /> */}
        </Routes>
      </Router>
    </>
  );
}

export default App;
