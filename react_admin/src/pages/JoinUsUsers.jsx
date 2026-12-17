import { Form, Badge, Row, Col, Button, Table, Modal } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import React, { useState, useEffect, useRef } from "react";
import ReactPaginate from "react-paginate";
import moment from "moment";
import { BiShow } from "react-icons/bi";
import LoadingSpinner from "../components/LoadingSpinner";
import StatusActionIcon from "../components/StatusActionIcon";
import Alert from "../components/Alert";
import axiosInstance from "../helper/constants/axiosInstance";
const adminAlias = import.meta.env.VITE_API_ADMIN_ALIAS;

// keep in sync with backend/src/validation/joinUsUser.validate.js
const USER_TYPES = {
  volunteer: { label: "Volunteer", bg: "primary" },
  teacher: { label: "Teacher", bg: "info" },
  donor: { label: "Donor", bg: "warning" },
  partner: { label: "Partner", bg: "dark" },
};

// keep in sync with website/src/constants/donationCategories.js
const DONATION_PURPOSES = {
  school: "Send a Child to School",
  women: "Help Women Gain Skills",
  higher_education: "Sponsor Higher Education",
  healthcare: "Support Healthcare Access",
};

const emptySearch = {
  filterKeyword: "",
  userType: "",
  status: "",
  startDate: "",
  endDate: "",
};

const UserTypeBadge = ({ userType }) => {
  const type = USER_TYPES[userType];
  return type ? (
    <Badge bg={type.bg} text={type.bg === "warning" || type.bg === "info" ? "dark" : undefined}>
      {type.label}
    </Badge>
  ) : (
    <Badge bg="light" text="dark">{userType}</Badge>
  );
};

const donationLabel = (key) => DONATION_PURPOSES[key] || key;

function JoinUsUsers() {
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
  const [selected, setSelected] = useState(null);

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
      // keep a valid range: end date defaults to today when only start date is picked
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

  const getJoinUsUsers = async () => {
    setIsLoading(true);
    const body = {
      params: { offset: offset, perPage: perPage, ...filteredData },
    };
    await axiosInstance
      .get(`/joinUsUser/list`, body)
      .then((response) => {
        if (response.data.status === "success") {
          setPageCount(Math.ceil(response.data?.totalRecords / perPage));
          setItems(response.data?.data);
          setTotalRecords(response.data?.totalRecords);
        } else {
          showAlert(response.data?.message || "Unable to load Join Us list.", "danger");
        }
      })
      .catch((error) => {
        console.log(">>> ", error?.status, error);
        if (error?.status === 403) {
          handleLogout();
          return;
        }
        showAlert("Unable to load Join Us list.", "danger");
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    getJoinUsUsers();
  }, [offset, perPage, filteredData]);

  const changeStatus = async (item) => {
    if (statusLockRef.current) return; // one status change at a time
    statusLockRef.current = true;
    const newStatus = item.status == 1 ? 0 : 1;
    setUpdatingId(item.id);
    await axiosInstance
      .post(`/joinUsUser/changeStatus`, {
        joinUsUserId: item.id,
        status: newStatus,
      })
      .then((response) => {
        if (response.data.status === "success") {
          setItems((prev) =>
            prev.map((row) => (row.id === item.id ? { ...row, status: newStatus } : row))
          );
          setSelected((prev) =>
            prev && prev.id === item.id ? { ...prev, status: newStatus } : prev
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

  // list shows a short preview; the full text is in the View popup
  const truncate = (text, len = 80) =>
    text && text.length > len ? text.substring(0, len).trimEnd() + "..." : text;

  // keeps long words / emails from stretching the table
  const wrapStyle = { wordBreak: "break-word", overflowWrap: "anywhere" };

  // one-line summary of the type-specific fields
  const detailsSummary = (item) => {
    switch (item.userType) {
      case "teacher":
        return `${item.teachingExperience ?? 0} yrs - ${item.subjects || ""}`;
      case "donor":
        return donationLabel(item.donationPurpose);
      default:
        return item.message;
    }
  };

  const showItems = () => {
    return isLoading == false ? (
      <Table className="table v-align-middle table-striped medium table-fit">
        <colgroup>
          <col style={{ width: "5%" }} />
          <col style={{ width: "9%" }} />
          <col style={{ width: "16%" }} />
          <col style={{ width: "20%" }} />
          <col style={{ width: "24%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "8%" }} />
        </colgroup>
        <thead>
          <tr>
            <th>Sr.</th>
            <th>Type</th>
            <th>Name / Organization</th>
            <th>Contact / Email</th>
            <th>Details</th>
            <th>Submitted On</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody className="text-muted">
          {items.map((item, $index) => (
            <tr key={item.id}>
              <td>{offset + $index + 1}</td>
              <td>
                <UserTypeBadge userType={item.userType} />
              </td>
              <td>
                {item.organizationName && (
                  <>
                    <span className="text-dark">{truncate(item.organizationName, 40)}</span>
                    <br />
                  </>
                )}
                {truncate(item.fullName, 40)}
              </td>
              <td>
                {item.phoneNumber && (
                  <>
                    {item.phoneNumber} <br />
                  </>
                )}
                {truncate(item.email, 40)}
              </td>
              <td>{truncate(detailsSummary(item), 70)}</td>
              <td>
                {moment(item.createdAt).format("DD-MM-YYYY")}
                <br />
                {moment(item.createdAt).format("hh:mm A")}
              </td>
              <td>
                {item.status == 1 ? (
                  <Badge bg="success">Active</Badge>
                ) : (
                  <Badge bg="secondary">In-active</Badge>
                )}
              </td>
              <td>
                <div className="d-flex align-items-center gap-1">
                  <a title="View" onClick={() => setSelected(item)} className="btn btn-icon p-1">
                    <BiShow />
                  </a>
                  <StatusActionIcon
                    status={item.status}
                    busy={updatingId === item.id}
                    onClick={() => changeStatus(item)}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    ) : (
      <LoadingSpinner />
    );
  };

  // type-specific rows for the View popup
  const detailRows = (item) => {
    switch (item.userType) {
      case "volunteer":
        return [["Why volunteer", item.message, true]];
      case "teacher":
        return [
          ["Teaching Experience", `${item.teachingExperience ?? 0} year(s)`],
          ["Subjects", item.subjects],
        ];
      case "donor":
        return [["Purpose of Donation", donationLabel(item.donationPurpose)]];
      case "partner":
        return [["Partnership Details", item.message, true]];
      default:
        return [];
    }
  };

  return (
    <>
      <Alert alert={alert} />
      <h1 className="h4 mb-4 font-secondary fw-medium">Join Us Users</h1>
      <div className="bg-white p-4 rounded mb-4">
        <h6 className="font-secondary text-muted fw-medium mb-4">Filters</h6>
        <Row>
          <Col md={4} lg>
            <Form.Group className="mb-3">
              <Form.Label>Search</Form.Label>
              <Form.Control
                type="text"
                name="filterKeyword"
                placeholder="Name / Email / Phone / Organization"
                value={search.filterKeyword}
                onChange={handleFilterChange}
              />
            </Form.Group>
          </Col>
          <Col md={4} lg>
            <Form.Group className="mb-3">
              <Form.Label>User Type</Form.Label>
              <Form.Select name="userType" value={search.userType} onChange={handleFilterChange}>
                <option value="">Select All</option>
                {Object.entries(USER_TYPES).map(([key, type]) => (
                  <option key={key} value={key}>
                    {type.label}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={4} lg>
            <Form.Group className="mb-3">
              <Form.Label>Status</Form.Label>
              <Form.Select name="status" value={search.status} onChange={handleFilterChange}>
                <option value="">Select All</option>
                <option value="1">Active</option>
                <option value="0">In-active</option>
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={6} lg>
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
          <Col md={6} lg>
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

      <Modal show={!!selected} onHide={() => setSelected(null)} centered scrollable size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Join Us Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selected && (
            <Table borderless className="mb-0">
              <tbody>
                <tr>
                  <th width="180">Type</th>
                  <td>
                    <UserTypeBadge userType={selected.userType} />
                  </td>
                </tr>
                {selected.organizationName && (
                  <tr>
                    <th>Organization</th>
                    <td style={wrapStyle}>{selected.organizationName}</td>
                  </tr>
                )}
                <tr>
                  <th>{selected.userType === "partner" ? "Contact Person" : "Name"}</th>
                  <td style={wrapStyle}>{selected.fullName}</td>
                </tr>
                <tr>
                  <th>Email</th>
                  <td style={wrapStyle}>
                    <a href={`mailto:${selected.email}`}>{selected.email}</a>
                  </td>
                </tr>
                {selected.phoneNumber && (
                  <tr>
                    <th>Phone Number</th>
                    <td>
                      <a href={`tel:${selected.phoneNumber}`}>{selected.phoneNumber}</a>
                    </td>
                  </tr>
                )}
                {detailRows(selected).map(([label, value, multiline]) => (
                  <tr key={label}>
                    <th>{label}</th>
                    <td
                      style={
                        multiline ? { whiteSpace: "pre-wrap", wordBreak: "break-word" } : wrapStyle
                      }
                    >
                      {value}
                    </td>
                  </tr>
                ))}
                <tr>
                  <th>Submitted On</th>
                  <td>{moment(selected.createdAt).format("DD-MM-YYYY hh:mm A")}</td>
                </tr>
                <tr>
                  <th>Status</th>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      {selected.status == 1 ? (
                        <Badge bg="success">Active</Badge>
                      ) : (
                        <Badge bg="secondary">In-active</Badge>
                      )}
                      <StatusActionIcon
                        status={selected.status}
                        busy={updatingId === selected.id}
                        onClick={() => changeStatus(selected)}
                      />
                    </div>
                  </td>
                </tr>
              </tbody>
            </Table>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" size="sm" onClick={() => setSelected(null)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default JoinUsUsers;
