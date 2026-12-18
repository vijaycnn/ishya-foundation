import React from "react";
import { Alert } from "react-bootstrap";
import { useParams } from "react-router-dom";
import { decode as base64_decode } from "base-64";
import ProgramForm from "../../components/ProgramForm";

const decodeId = (value) => {
  try {
    return parseInt(base64_decode(value).split("+")[1]) || 0;
  } catch {
    return 0;
  }
};

const EditProgram = () => {
  const programId = decodeId(useParams().id);

  if (programId <= 0) {
    return <Alert variant="danger">⚠️ Invalid Program ID.</Alert>;
  }
  return <ProgramForm key={programId} programId={programId} />;
};

export default EditProgram;
