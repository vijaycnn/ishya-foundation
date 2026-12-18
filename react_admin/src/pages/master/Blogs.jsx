import { Badge, Row, Col, Button, Table, Form, Alert } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import React, { useState, useEffect } from "react";
import ReactPaginate from "react-paginate";
import moment from "moment";
import { BiPencil, BiTrash, BiCheckCircle, BiXCircle } from "react-icons/bi";
import LoadingSpinner from "../../components/LoadingSpinner";
import axiosInstance from "../../helper/constants/axiosInstance";
const adminAlias = import.meta.env.VITE_API_ADMIN_ALIAS;
import { decode as base64_decode, encode as base64_encode } from "base-64";

// keep in sync with backend/src/validation/blog.validate.js
const BLOG_STATUS = { INACTIVE: 0, ACTIVE: 1, UNDER_REVIEW: 2 };
const statusBadge = (status) => {
  if (status == BLOG_STATUS.ACTIVE) return <Badge bg="success">Active</Badge>;
  if (status == BLOG_STATUS.UNDER_REVIEW) return <Badge bg="warning" text="dark">Under Review</Badge>;
  return <Badge bg="secondary">In-active</Badge>;
};
const typeBadge = (categoryType) =>
  categoryType === "user"
    ? <Badge bg="info" text="dark">User</Badge>
    : <Badge bg="primary">Admin</Badge>;

function Blog() {
  const [offset, setOffset] = useState(0);
  const [perPage, setPerPage] = useState(20);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);
  const [items, setItems] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const pageType = `news`;

  const navigate = useNavigate();

  const [filteredData, setFilteredData] = useState({});
  const [search, setSearch] = useState({
    blogType: "",
    blogStatus: "",
  });
  const [actionMsg, setActionMsg] = useState({ type: "", text: "" });
  const formatDate = (date) => new Date(date).toISOString().split("T")[0];
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    const today = formatDate(new Date());

    setSearch((prev) => {
      let updated = { ...prev, [name]: value };

      if (name === "startDate") {
        // If startDate <= today → auto-set endDate to today
        if (value && value <= today) {
          updated.endDate = today;
        }
      }

      return updated;
    });
  };
  const searchData = () => {
    setFilteredData(search);
    setOffset(0);
    setCurrentPage(0);
  };

  const reset = () => {
    setSearch({
      blogType: "",
      blogStatus: "",
    });
    setFilteredData({});
    setOffset(0);
    setCurrentPage(0);
  };

  const handlePageClick = (e) => {
    const selectedPage = e.selected;
    let offset = selectedPage * perPage;
    setCurrentPage(selectedPage);
    setOffset(offset);
  };
  const getBlogs = async () => {
    setIsLoading(true);

    const body = {
      params: { offset: offset, perPage: perPage, ...filteredData },
    };
    // console.log('body>>> ', body);
    await axiosInstance
      .get(`/blog/list`, body)
      .then((response) => {
        // console.log('>>> ', response.data);
        setIsLoading(false);
        if (response.data.status === "success") {
          setPageCount(Math.ceil(response.data?.totalRecords / perPage));
          setItems(response.data?.data);
          setTotalRecords(response.data?.totalRecords);
        }
      })
      .catch((error) => {
        console.log(">>> ", error.status, error);
        if (error.status === 403) {
          // alert('Session Timeout');
          handleLogout();
        }
        setIsLoading(false);
      });
  };

  // newStatus: 1 = Active (approve / publish), 0 = In-active (reject / hide)
  const changeStatus = async (blogId, newStatus) => {
    setIsLoading(true);
    setActionMsg({ type: "", text: "" });

    const body = { blogId, status: newStatus };
    await axiosInstance
      .post(`/blog/changeStatus`, body)
      .then((response) => {
        setIsLoading(false);
        if (response.data.status === "success") {
          const { publishAt } = response.data.data || {};
          setItems((prev) =>
            prev.map((row) =>
              row.id === blogId
                ? { ...row, status: newStatus, publishAt: publishAt || row.publishAt }
                : row
            )
          );
          setActionMsg({ type: "success", text: response.data.message });
        } else {
          setActionMsg({ type: "danger", text: response.data.message || "Unable to update the blog." });
        }
      })
      .catch((error) => {
        console.log(">>> ", error.status, error);
        if (error.status === 403) {
          // alert('Session Timeout');
          handleLogout();
        }
        setActionMsg({ type: "danger", text: error?.response?.data?.message || "Unable to update the blog." });
        setIsLoading(false);
      });
    setIsLoading(false);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("isAuthenticated");
    localStorage.clear("auth-token");
    localStorage.clear();
    navigate(adminAlias);
  };

  useEffect(() => {
    if (!isLoading) {
      getBlogs();
    }
  }, [offset, perPage, filteredData]);

  const showItems = () => {
    return isLoading == false ? (
      <>
        <Table responsive className="table v-align-middle table-striped medium">
          <thead>
            <tr>
              <th>Image</th>
              <th>Type</th>
              <th>Title</th>
              <th>PublishAt</th>
              <th>Publish By</th>
              {/* <th>Description</th> */}
              <th>Status</th>
              <th width="120" className="col-fixed">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="text-muted">
            {items.map((item, $index) => {
              return (
                <>
                  <tr key={item.id}>
                    <td>
                      {item.fileUrl ? (
                        <img
                          src={item.fileUrl}
                          height={60}
                          width={60}
                          alt="img"
                        />
                      ) : (
                        <small className="text-muted">No image</small>
                      )}
                    </td>
                    <td>{typeBadge(item.categoryType)}</td>
                    <td>{item.title}</td>
                    <td>{item.publishAt ? moment(item.publishAt).format('DD MMM, YYYY') : "-"}</td>
                    <td>
                      {item.publishBy}
                      {item.authorEmail && (
                        <><br /><small className="text-muted">{item.authorEmail}</small></>
                      )}
                    </td>
                    <td>{statusBadge(item.status)}</td>
                    <td className="col-fixed">
                      <Link
                        title="Edit"
                        to={`${adminAlias}/editBlog/${base64_encode(
                          `Hvg_myg8Bbg5vvdgvpp+` + item.id
                        )}`}
                        className="btn btn-icon"
                      >
                        <BiPencil />
                      </Link>
                      &nbsp;
                      {item.status == BLOG_STATUS.UNDER_REVIEW ? (
                        <>
                          <Link
                            title="Approve & publish"
                            onClick={() => changeStatus(item.id, BLOG_STATUS.ACTIVE)}
                            className="btn btn-icon text-success"
                          >
                            <BiCheckCircle />
                          </Link>
                          &nbsp;
                          <Link
                            title="Reject (In-active)"
                            onClick={() => changeStatus(item.id, BLOG_STATUS.INACTIVE)}
                            className="btn btn-icon text-danger"
                          >
                            <BiXCircle />
                          </Link>
                        </>
                      ) : (
                        <Link
                          title={item.status == 1 ? "In-Active" : "Active"}
                          onClick={() =>
                            changeStatus(item.id, item.status == 1 ? BLOG_STATUS.INACTIVE : BLOG_STATUS.ACTIVE)
                          }
                          className="btn btn-icon"
                        >
                          <BiTrash />
                        </Link>
                      )}
                    </td>
                  </tr>
                </>
              );
            })}
          </tbody>
        </Table>
      </>
    ) : (
      <LoadingSpinner />
    );
  };
  return (
    <>
      <h1 className="h4 mb-4 font-secondary fw-medium">Blogs</h1>

      <div className="bg-white p-4 rounded mb-4">
        <h6 className="font-secondary text-muted fw-medium mb-4">Filters</h6>
        <Row>
          <Col md={4}>
            <Form.Group className="mb-3">
              <Form.Label>Blog Type</Form.Label>
              <Form.Select name="blogType" value={search.blogType} onChange={handleFilterChange}>
                <option value="">All</option>
                <option value="admin">Admin</option>
                <option value="user">User (from website)</option>
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group className="mb-3">
              <Form.Label>Status</Form.Label>
              <Form.Select name="blogStatus" value={search.blogStatus} onChange={handleFilterChange}>
                <option value="">All</option>
                <option value="2">Under Review</option>
                <option value="1">Active</option>
                <option value="0">In-active</option>
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={4}>
            <div className="d-flex justify-content-center gap-2 mt-4">
              <Button variant="primary" size="sm" onClick={searchData}>
                <span>Search</span>
              </Button>
              <Button variant="outline-secondary" size="sm" onClick={reset}>
                Reset
              </Button>
            </div>
          </Col>
        </Row>
      </div>

      {actionMsg.text && (
        <Alert variant={actionMsg.type} dismissible onClose={() => setActionMsg({ type: "", text: "" })}>
          {actionMsg.text}
        </Alert>
      )}

      <div className="table-view bg-white rounded-4 p-4">
        <div className="mb-3 d-flex justify-content-between align-items-center">
          <div className="text-muted">
            Total Records :{" "}
            <span className="text-dark fw-bold">
              {totalRecords ? totalRecords : 0}
            </span>
          </div>
          <div>
            <Link
              to={`${adminAlias}/addBlog`}
              className="btn btn-primary btn-sm"
            >
              <span className="nav-link-text">Add Blog</span>
            </Link>
          </div>
        </div>
        {items && items.length > 0 ? (
          showItems()
        ) : (
          <>
            <div className="d-flex text-muted justify-content-center p-5 w-100 align-items-center flex-column">
              <i className="fa fa-database fa-3x mb-3"></i>
              <p>Sorry, no record found!</p>
            </div>
          </>
        )}
      </div>
      {items ? (
        items.length > 0 ? (
          <ReactPaginate
            previousLabel={"prev"}
            nextLabel={"next"}
            breakLabel={"..."}
            breakClassName={"break-me"}
            pageCount={pageCount}
            forcePage={currentPage} // back to page 1 when filters change
            marginPagesDisplayed={2}
            pageRangeDisplayed={5}
            onPageChange={handlePageClick}
            containerClassName={
              "pagination justify-content-center flex-wrap mt-3"
            }
            previousClassName={"page-item"}
            previousLinkClassName={"page-link"}
            pageClassName={"page-item"}
            pageLinkClassName={"page-link"}
            nextClassName={"page-item"}
            nextLinkClassName={"page-link"}
            subContainerClassName={"pages pagination"}
            activeClassName={"active"}
          />
        ) : null
      ) : null}
    </>
  );
}

export default Blog;
