import { Form, Badge, Row, Col, Button, Table } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import React, { useState, useEffect, useRef } from "react";
import ReactPaginate from "react-paginate";
import moment from "moment";
import LoadingSpinner from "../components/LoadingSpinner";
import StatusActionIcon from "../components/StatusActionIcon";
import Alert from "../components/Alert";
import axiosInstance from "../helper/constants/axiosInstance";
const adminAlias = import.meta.env.VITE_API_ADMIN_ALIAS;

const emptySearch = {
  filterKeyword: "",
  status: "",
  startDate: "",
  endDate: "",
};

function SubscribeUsers() {
  const [offset, setOffset] = useState(0);
  const [perPage] = useState(20);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);
  const [items, setItems] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  // instant lock (state updates only apply after re-render, so rapid clicks could slip through)
  const statusLockRef = useRef(false);
  const [alert, setAlert] = useState(null);

  const navigate = useNavigate();

  const [filteredData, setFilteredData] = useState({});
  const [search, setSearch] = useState(emptySearch);

  const showAlert = (message, type) => {
    setAlert({ message, type });
    setTimeout(() => setAlert(null), 3000);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("isAuthenticated");
    localStorage.clear("auth-token");
    localStorage.clear();
    navigate(adminAlias);
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setSearch((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === "startDate" && value && !prev.endDate) {
        updated.endDate = moment().format("YYYY-MM-DD");
      }
      return updated;
    });
  };

  const searchData = () => {
    if (search.startDate && search.endDate && search.startDate > search.endDate) {
      showAlert("Start date cannot be after end date.", "danger");
      return;
    }
    setFilteredData(search);
    setOffset(0);
    setCurrentPage(0);
  };

  const reset = () => {
    setSearch(emptySearch);
    setFilteredData({});
    setOffset(0);
    setCurrentPage(0);
  };

  const handlePageClick = (e) => {
    setCurrentPage(e.selected);
    setOffset(e.selected * perPage);
  };

  const getSubscribeUsers = async () => {
    setIsLoading(true);
    const body = {
      params: { offset: offset, perPage: perPage, ...filteredData },
    };
    await axiosInstance
      .get(`/subscribeUser/list`, body)
      .then((response) => {
        if (response.data.status === "success") {
          setPageCount(Math.ceil(response.data?.totalRecords / perPage));
          setItems(response.data?.data);
          setTotalRecords(response.data?.totalRecords);
        } else {
          showAlert(response.data?.message || "Unable to load subscriber list.", "danger");
        }
      })
      .catch((error) => {
        console.log(">>> ", error?.status, error);
        if (error?.status === 403) {
          handleLogout();
          return;
        }
        showAlert("Unable to load subscriber list.", "danger");
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    getSubscribeUsers();
  }, [offset, perPage, filteredData]);

  const changeStatus = async (item) => {
    if (statusLockRef.current) return; // one status change at a time
    statusLockRef.current = true;
    const newStatus = item.status == 1 ? 0 : 1;
    setUpdatingId(item.id);
    await axiosInstance
      .post(`/subscribeUser/changeStatus`, {
        subscribeUserId: item.id,
        status: newStatus,
      })
      .then((response) => {
        if (response.data.status === "success") {
          setItems((prev) =>
            prev.map((row) =>
              row.id === item.id ? { ...row, status: newStatus } : row
            )
          );
          showAlert(response.data.message, "success");
        } else {
          showAlert(response.data?.message || "Status update failed.", "danger");
        }
      })
      .catch((error) => {
        console.log(">>> ", error?.status, error);
        if (error?.status === 403) {
          handleLogout();
          return;
        }
        showAlert(error?.response?.data?.message || "Status update failed.", "danger");
      })
      .finally(() => {
        statusLockRef.current = false;
        setUpdatingId(null);
      });
  };

  const showItems = () => {
    return isLoading == false ? (
      <Table responsive className="table v-align-middle table-striped medium">
        <thead>
          <tr>
            <th>Sr. No.</th>
            <th>Email</th>
            <th>Subscribed On</th>
            <th>Status</th>
            <th width="100" className="col-fixed">
              Action
            </th>
          </tr>
        </thead>
        <tbody className="text-muted">
          {items.map((item, $index) => (
            <tr key={item.id}>
              <td>{offset + $index + 1}</td>
              <td style={{ maxWidth: "380px", wordBreak: "break-word", overflowWrap: "anywhere" }}>
                <a href={`mailto:${item.email}`}>{item.email}</a>
              </td>
              <td style={{ whiteSpace: "nowrap" }}>
                {moment(item.createdAt).format("DD-MM-YYYY hh:mm A")}
              </td>
              <td>
                {item.status == 1 ? (
                  <Badge bg="success">Active</Badge>
                ) : (
                  <Badge bg="secondary">In-active</Badge>
                )}
              </td>
              <td className="col-fixed">
                <StatusActionIcon
                  status={item.status}
                  busy={updatingId === item.id}
                  onClick={() => changeStatus(item)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    ) : (
      <LoadingSpinner />
    );
  };

  return (
    <>
      <Alert alert={alert} />
      <h1 className="h4 mb-4 font-secondary fw-medium">Subscribers</h1>
      <div className="bg-white p-4 rounded mb-4">
        <h6 className="font-secondary text-muted fw-medium mb-4">Filters</h6>
        <Row>
          <Col md={3}>
            <Form.Group className="mb-3">
              <Form.Label>Search</Form.Label>
              <Form.Control
                type="text"
                name="filterKeyword"
                placeholder="Email"
                maxLength={150}
                value={search.filterKeyword}
                onChange={handleFilterChange}
              />
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group className="mb-3">
              <Form.Label>Status</Form.Label>
              <Form.Select name="status" value={search.status} onChange={handleFilterChange}>
                <option value="">Select All</option>
                <option value="1">Active</option>
                <option value="0">In-active</option>
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group className="mb-3">
              <Form.Label>Duration - Start Date</Form.Label>
              <Form.Control
                type="date"
                name="startDate"
                value={search.startDate}
                onChange={handleFilterChange}
              />
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group className="mb-3">
              <Form.Label>Duration - End Date</Form.Label>
              <Form.Control
                type="date"
                name="endDate"
                min={search.startDate || undefined}
                value={search.endDate}
                onChange={handleFilterChange}
              />
            </Form.Group>
          </Col>
        </Row>
        <div className="d-flex justify-content-center gap-2">
          <Button variant="primary" size="sm" onClick={searchData}>
            <span>Search</span>
          </Button>
          <Button variant="outline-secondary" size="sm" onClick={reset}>
            Reset
          </Button>
        </div>
      </div>

      <div className="table-view bg-white rounded-4 p-4">
        <div className="text-muted mb-3">
          Total Records :{" "}
          <span className="text-dark fw-bold">{totalRecords ? totalRecords : 0}</span>
        </div>
        {isLoading && !items ? (
          <LoadingSpinner />
        ) : items && items.length > 0 ? (
          showItems()
        ) : (
          <div className="d-flex text-muted justify-content-center p-5 w-100 align-items-center flex-column">
            <i className="fa fa-database fa-3x mb-3"></i>
            <p>Sorry, no record found!</p>
          </div>
        )}
      </div>

      {items && items.length > 0 ? (
        <ReactPaginate
          previousLabel={"prev"}
          nextLabel={"next"}
          breakLabel={"..."}
          breakClassName={"break-me"}
          pageCount={pageCount}
          forcePage={currentPage}
          marginPagesDisplayed={2}
          pageRangeDisplayed={5}
          onPageChange={handlePageClick}
          containerClassName={"pagination justify-content-center flex-wrap mt-3"}
          previousClassName={"page-item"}
          previousLinkClassName={"page-link"}
          pageClassName={"page-item"}
          pageLinkClassName={"page-link"}
          nextClassName={"page-item"}
          nextLinkClassName={"page-link"}
          activeClassName={"active"}
        />
      ) : null}
    </>
  );
}

export default SubscribeUsers;
