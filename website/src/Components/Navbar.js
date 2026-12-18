"use client";

import media from "@/lib/media";
import React, { useEffect, useState } from "react";
import "../Styles/Navbar.css";
import Logo from "../Images/IshyaLogo.png";
import { FaSearch, FaHandsHelping, FaBars, FaTimes } from "react-icons/fa";
import Link from "next/link";
import { OPEN_SUBSCRIBE_POPUP_EVENT } from "./SubscribePopup";
import { toMenuSlug } from "@/lib/programCategory";

const Navbar = ({homeData, menu}) => {

  const programList = ["All", ...menu.map(item => item.name)];
  useEffect(() => {
    localStorage.setItem("menu",JSON.stringify(programList));
  }, [menu]);

  const [openMenus, setOpenMenus] = useState({});
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // console.log('homeData nav >>>>>>>', homeData);
  const handleMouseEnter = (menuName) => {
    setOpenMenus((prev) => ({
      ...prev,
      [menuName]: true,
    }));
  };

  const handleMouseLeave = (menuName) => {
    setOpenMenus((prev) => ({
      ...prev,
      [menuName]: false,
    }));
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const navItems = [
    {
      label: "About Us",
      link: "/about-us/who-are-we",
      menu: ["Who are we", "Finances & Reporting", "Ishya Learning Centre"],
      // menu: [ "Ishya Learning Centre"],

    },
    {
      label: "Our Programs",
      link: "/ourprograms",
      menu: programList,
      // [
      //   "All",
      //   "Education",
      //   "Health & Wellbeing",
      //   "Community Development",
      //   "Women Empowerment",
      //   "Environment",
      //   "Art & Culture",
      // ],
    },
    {
      label: "Media & Coverage",
      link: "/media-&-coverage",
      menu: ["Gallery", "Blog", "News", "Newsletter"],
    },
    {
      label: "Contact Us",
      link: "/contactus",
    },
  ];

//   console.log("Navbar menu >>>", menu);
// console.log("Navbar programList >>>", programList);
// console.log("Navbar navItems >>>", navItems);
// console.log("openMenus >>>", openMenus);

  return (
    <div>
      <nav className="navbar">
        <div className="navbar-upper">
          <ul className="navbar-left">
            <li>
              <a href="tel:9871005650">
                <span>{homeData.contactNumber}</span>
              </a>
            </li>
          </ul>
          <ul className="navbar-right">
            <li>
              <Link href="/partnerships">Partnerships</Link>
            </li>
            <li>
              <a
                href="#subscribe"
                role="button"
                onClick={(e) => {
                  e.preventDefault();
                  window.dispatchEvent(new Event(OPEN_SUBSCRIBE_POPUP_EVENT));
                }}
              >
                Subscribe to our Newsletter
              </a>
            </li>
          </ul>
        </div>
        <div className="navbar-lower">
          <div className="mobile-logo-menu">
            {!isMobileMenuOpen && (
              <Link href="/">
                <img
                  src={media(Logo)}
                  alt="Logo"
                  className="logo"
                  style={{ width: "70px" }}
                />
              </Link>
            )}
            <button
              className="mobile-menu-btn"
              onClick={toggleMobileMenu}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {isMobileMenuOpen ? <FaTimes /> : <FaBars />}
            </button>
          </div>

          <ul
            className={`menu-items ${isMobileMenuOpen ? "show-mobile-menu" : ""}`}
          >
            {
              <li className="desktop-logo">
                <Link href="/">
                  <img
                    src={media(Logo)}
                    alt="Logo"
                    className="logo"
                    style={{ width: "70px" }}
                  />
                </Link>
              </li>
            }
            {navItems.map((item) => (
              <li
                key={item.label}
                onMouseEnter={
                  item.menu ? () => handleMouseEnter(item.label) : null
                }
                onMouseLeave={
                  item.menu ? () => handleMouseLeave(item.label) : null
                }
                className={item.menu ? "has-menu" : ""}
              >
                <Link href={item.link} onClick={() => setIsMobileMenuOpen(false)}>
                  {item.label}
                </Link>
                {item.menu && openMenus[item.label] && (
                  <ul className="dropdown-menu">
                    {item.menu.map((menuItem) => (
                      <li key={menuItem}>
                        <Link
                          href={`/${toMenuSlug(item.label)}/${toMenuSlug(menuItem)}`}
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          {menuItem}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}

            <li className="navbar-support">
              <Link href="/donate" onClick={() => setIsMobileMenuOpen(false)}>
                <button className="support-btn">
                  <FaHandsHelping style={{ marginRight: "10px" }} />
                  <span>Support a Cause</span>
                </button>
              </Link>
            </li>
          </ul>
        </div>
      </nav>
    </div>
  );
};

export default Navbar;
