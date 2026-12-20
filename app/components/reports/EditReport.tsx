"use client";

import { ChangeEvent, Suspense, use, useEffect, useState } from "react";
import type { ChangeEventHandler } from "react";
import { toast } from "sonner";
import type {
  ActionResult,
  AuthSession,
  FullReport,
  FullReportedDevice,
  FullDeviceInfo,
  SourceWithReports
} from "@/lib/local-types";
import { report_status, source_type, support_type } from "@/app/generated/prisma/enums";
import { Button, LoadingSpinner } from "@/app/components/Button";
import { getMatchedDevices } from '@/app/reports/[id]/actions';
import {
  updateReportSource,
  updateReportStatus,
  updateReportedDevice,
  updateReportedIssues,
  updateReportedOtherDeviceNames
} from '@/app/reports/[id]/edit/actions';


interface EditSourceDisplayProps {
  index: number;
  source: SourceWithReports;
  userId: string;
}

const EditSourceDisplay = ({ index, source, userId }: EditSourceDisplayProps) => {

  const [loading, setLoading] = useState(false);
  const [showSourceUrlField, setShowSourceUrlField] = useState(source.source_type === source_type.website);

  const handleSourceTypeChange: ChangeEventHandler<HTMLSelectElement> = (event) => {
    if (event.target.value === source_type.website) {
      setShowSourceUrlField(true);
    } else {
      setShowSourceUrlField(false);
    }
  };

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    const formData = new FormData(event.currentTarget);
    const result = await updateReportSource(formData);
    if (result.ok) {
      toast.success(result.data);
    } else {
      toast.error(result.error);
    }
    setLoading(false);
  };

  return (
    <div>
      <form onSubmit={handleSubmit} className="grid grid-cols-3 gap-2 max-w-fit">
        <div className="col-span-3 font-bold">
          Source #{index + 1}
        </div>
        {source.name && (
          <>
            <div className="font-bold">
              Name:
            </div>
            <div className="col-span-2">
              <input type="text" name="sourceName" defaultValue={source.name} />
            </div>
          </>
        )}
        <>
          <div className="font-bold">
            Type:
          </div>
          <div className="col-span-2">
            <select name="sourceType" defaultValue={source.source_type} onChange={handleSourceTypeChange}>
              {Object.values(source_type).map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
        </>
        {showSourceUrlField && (
          <>
            <div className="font-bold">
              URL:
            </div>
            <div className="col-span-2">
              <input type="text" name="sourceUrl" defaultValue={source.url ?? ""} />
            </div>
          </>
        )}
        <input type="hidden" name="sourceId" value={String(source.id)} />
        <input type="hidden" name="reportId" value={String(source.report_id)} />
        <input type="hidden" name="userId" value={userId} />
        <div className="col-span-3 mt-1">
          <Button type="submit">
            {loading && <LoadingSpinner />}
            Update Source #{index + 1}
          </Button>
        </div>
      </form>
    </div>
  );
}

interface EditDeviceDisplayProps {
  report: FullReport;
  device: FullReportedDevice;
  matchedDevices?: FullDeviceInfo[];
}

const EditDeviceDisplay = ({ report, device, matchedDevices }: EditDeviceDisplayProps) => {

  enum SubmitType {
    Device = "device",
    Issues = "issues",
    OtherNames = "otherNames"
  }

  const [loadingDevice, setLoadingDevice] = useState(false);
  const [loadingIssues, setLoadingIssues] = useState(false);
  const [loadingOtherNames, setLoadingOtherNames] = useState(false);

  interface valueField {
    value: string;
  }

  const [addedIssueFields, setAddedIssueFields] = useState<valueField[]>([]);
  const [addedOtherDeviceNameVendorFields, setAddedOtherDeviceNameVendorFields] = useState<valueField[]>([]);
  const [addedOtherDeviceNameProductFields, setAddedOtherDeviceNameProductFields] = useState<valueField[]>([]);

  const handleAddedIssueChange = (index: number, event: ChangeEvent<HTMLTextAreaElement>) => {
    const data = [...addedIssueFields];
    data[index].value = event.target.value;
    setAddedIssueFields(data);
  };

  const handleAddedOtherDeviceNameVendorChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const data = [...addedOtherDeviceNameVendorFields];
    data[index].value = event.target.value;
    setAddedOtherDeviceNameVendorFields(data);
  };

  const handleAddedOtherDeviceNameProductChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const data = [...addedOtherDeviceNameProductFields];
    data[index].value = event.target.value;
    setAddedOtherDeviceNameProductFields(data);
  };

  const addIssueField = () => {
    setAddedIssueFields([...addedIssueFields, { value: '' }]);
  };

  const addOtherDeviceNameField = () => {
    setAddedOtherDeviceNameVendorFields([...addedOtherDeviceNameVendorFields, { value: '' }]);
    setAddedOtherDeviceNameProductFields([...addedOtherDeviceNameProductFields, { value: '' }]);
  };


  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>, submitType: SubmitType) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    let result;
    switch (submitType) {
      case SubmitType.Device:
        setLoadingDevice(true);
        result = await updateReportedDevice(formData);
        setLoadingDevice(false);
        break;
      case SubmitType.Issues:
        setLoadingIssues(true);
        result = await updateReportedIssues(formData);
        setLoadingIssues(false);
        break;
      case SubmitType.OtherNames:
        setLoadingOtherNames(true);
        result = await updateReportedOtherDeviceNames(formData);
        setLoadingOtherNames(false);
        break;
    }
    if (result.ok) {
      toast.success(result.data);
      if (submitType === SubmitType.Issues) {
        setAddedIssueFields([]);
      } else if (submitType === SubmitType.OtherNames) {
        setAddedOtherDeviceNameVendorFields([]);
        setAddedOtherDeviceNameProductFields([]);
      }
    } else {
      toast.error(result.error);
    }
  };


  return (
    <div className="my-2 grid grid-cols-1 sm:grid-cols-2 gap-y-6">
      <div>
        <form
          onSubmit={(e) => handleSubmit(e, SubmitType.Device)}
          className="grid grid-cols-3 gap-2"
        >
          <input type="hidden" name="reportId" value={String(device.report_id)} />
          <input type="hidden" name="userId" value={report.user_id} />
          <input type="hidden" name="deviceId" value={String(device.id)} />
          <div className="font-bold">
            Bus:
          </div>
          <div className="col-span-2">
            <input type="text" name="bus" defaultValue={device.bus} />
          </div>
          <div className="font-bold">
            Vendor ID:
          </div>
          <div className="col-span-2">
            <input type="text" name="vendorId" defaultValue={device.vendor_id} />
          </div>
          <div className="font-bold">
            Product ID:
          </div>
          <div className="col-span-2">
            <input type="text" name="productId" defaultValue={device.product_id} />
          </div>
          <div className="font-bold">
            Vendor:
          </div>
          <div className="col-span-2">
            <input type="text" name="vendorName" defaultValue={device.reported_vendor ?? ""} />
          </div>
          <div className="font-bold">
            Product:
          </div>
          <div className="col-span-2">
            <input type="text" name="productName" defaultValue={device.reported_product ?? ""} />
          </div>
          <div className="font-bold">
            Driver:
          </div>
          <div className="col-span-2">
            <input type="text" name="driverName" defaultValue={device.reported_driver ?? ""} />
          </div>
          <div className="font-bold">
            Support Status:
          </div>
          <div className="col-span-2">
            <select name="supportStatus" defaultValue={device.support_status}>
              {Object.values(support_type).map(status => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-3">
            {device.reported_issues.map(issue => (
              <input key={issue.id} type="hidden" name="reportedIssues" value={String(issue.id)} />
            ))}
            {device.reported_other_device_names.map(name => (
              <input key={name.id} type="hidden" name="reportedOtherDeviceNames" value={String(name.id)} />
            ))}
            <Button type="submit" disabled={loadingDevice}>
              {loadingDevice && <LoadingSpinner />}
              Update Device
            </Button>
          </div>
        </form>

        <div className="mt-4">
          <div className="font-bold">
            Issues:
          </div>
            <form
              onSubmit={(e) => handleSubmit(e, SubmitType.Issues)}
              className="px-4"
            >
              <input type="hidden" name="userId" value={String(report.user_id)} />
              <input type="hidden" name="deviceId" value={String(device.id)} />
              <input type="hidden" name="reportedIssueCount" value={String(device.reported_issues.length)} />
              {device.reported_issues.map((issue, index) => (
                <div key={index} className="grid grid-cols-3 gap-4">
                  <input type="hidden" name={`reportedIssueId${index}`} value={String(issue.id)} />
                  <div className="font-bold">
                    Issue #{index + 1}:
                  </div>
                  <textarea
                    className="px-4 col-span-2"
                    name={`reportedIssueText${index}`}
                    defaultValue={issue.description}
                    key={issue.id}
                  />
                </div>
              ))}
              <input type="hidden" name="addedIssueCount" value={String(addedIssueFields.length)} />
              {addedIssueFields.map((issue, index) => (
                <div key={index} className="grid grid-cols-3 gap-4 mt-2">
                  <div className="font-bold">
                    Issue #{device.reported_issues.length + index + 1}:
                  </div>
                  <textarea
                    className="px-4 col-span-2"
                    name={`addedIssueText${index}`}
                    value={issue.value}
                    onChange={(e) => handleAddedIssueChange(index, e)}
                  />
                </div>
              ))}
              <div className="mt-1">
                <Button type="button" onClick={addIssueField}>
                  Add Issue
                </Button>
              </div>
              <div className="mt-2">
                <Button type="submit" disabled={loadingIssues}>
                  {loadingIssues && <LoadingSpinner />}
                  Update Reported Issues
                </Button>
              </div>
            </form>
        </div>

        <div className="mt-4">
          <div className="font-bold">
            Other device names:
          </div>
            <form
              onSubmit={(e) => handleSubmit(e, SubmitType.OtherNames)}
              className="px-4"
            >
              <input type="hidden" name="userId" value={String(report.user_id)} />
              <input type="hidden" name="deviceId" value={String(device.id)} />
              <input type="hidden" name="reportedOtherDeviceNameCount" value={String(device.reported_other_device_names.length)} />
              {device.reported_other_device_names.map((name, index) => (
                <div key={index} className="grid grid-cols-3 gap-2">
                  <input type="hidden" name={`reportedOtherDeviceNameId${index}`} value={String(name.id)} />
                  <div className="col-span-3 mt-1 font-bold">
                    Other Device Name #{index + 1}:
                  </div>
                  <div className="font-bold">
                    Vendor:
                  </div>
                  <div className="col-span-2">
                    <input
                      type="text"
                      name={`reportedOtherDeviceNameVendorText${index}`}
                      defaultValue={name.vendor_name}
                      key={`${name.id}-${name.vendor_name}`}
                    />
                  </div>
                  <div className="font-bold">
                    Product:
                  </div>
                  <div className="col-span-2">
                    <input
                      type="text"
                      name={`reportedOtherDeviceNameProductText${index}`}
                      defaultValue={name.product_name}
                      key={`${name.id}-${name.product_name}`}
                    />
                  </div>
                </div>
              ))}
              <input type="hidden" name="addedOtherDeviceNameCount" value={String(addedOtherDeviceNameVendorFields.length)} />
              {addedOtherDeviceNameVendorFields.map((name, index) => (
                <div key={index} className="grid grid-cols-3 gap-2 mt-2">
                  <div className="col-span-3 font-bold">
                    Other Device Name #{device.reported_other_device_names.length + index + 1}:
                  </div>
                  <div className="font-bold">
                    Vendor:
                  </div>
                  <div className="col-span-2">
                    <input
                      type="text"
                      name={`addedOtherDeviceNameVendor${index}`}
                      value={addedOtherDeviceNameVendorFields[index].value}
                      onChange={(e) => handleAddedOtherDeviceNameVendorChange(index, e)}
                    />
                  </div>
                  <div className="font-bold">
                    Product:
                  </div>
                  <div className="col-span-2">
                    <input
                      type="text"
                      name={`addedOtherDeviceNameProduct${index}`}
                      value={addedOtherDeviceNameProductFields[index].value}
                      onChange={(e) => handleAddedOtherDeviceNameProductChange(index, e)}
                    />
                  </div>
                </div>
              ))}
              <div className="mt-2">
                <Button type="button" onClick={addOtherDeviceNameField}>
                  Add Other Device Name
                </Button>
              </div>
              <div className="mt-2">
                <Button type="submit" disabled={loadingOtherNames}>
                  {loadingOtherNames && <LoadingSpinner />}
                  Update Reported Other Device Names
                </Button>
              </div>
            </form>
        </div>
      </div>

      <div>
        <div className="font-bold">
          VID/PID Matches Existing Devices:
        </div>
        {matchedDevices && matchedDevices.length > 0 ? (
          <>
            {matchedDevices.map(matchedDevice => (
              <div key={matchedDevice.id} className="px-4 mt-2 grid grid-cols-3 gap-2">
                <div className="font-bold">
                  Vendor:
                </div>
                <div className="col-span-2">
                  {matchedDevice.vendors.name}
                </div>
                <div className="font-bold">
                  Product:
                </div>
                <div className="col-span-2">
                  {matchedDevice.name}
                </div>
                <div className="font-bold">
                  Driver:
                </div>
                <div className="col-span-2">
                 {matchedDevice.drivers?.name ?? ""}
                </div>

                <div className="font-bold col-span-3">
                  Issues:
                </div>
                <div className="col-span-3 px-4">
                  {matchedDevice.issues.length > 0 ? (
                    matchedDevice.issues.map(issue => (
                      <div className="px-4" key={issue.id}>
                        {issue.description}
                      </div>
                    ))
                  ) : <div>No known issues</div>}
                </div>

                <div className="font-bold col-span-3">
                  Other Device Names:
                </div>
                <div className="col-span-3 px-4">
                  {matchedDevice.other_device_names.length > 0 ? (
                    matchedDevice.other_device_names.map(name => (
                      <div className="px-4" key={name.id}>
                        {name.vendor_name} {name.device_name}
                      </div>
                    ))
                  ) : <div>No other device names</div>}
                </div>

              </div>
            ))}
          </>
        ) : "No matching devices"}
      </div>
    </div>
  );
}

interface EditDevicesProps {
  report: FullReport;
}

const EditDevices = ({ report }: EditDevicesProps) => {

  const [matchMap, setMatchMap] = useState<Map<bigint, FullDeviceInfo[]>>(new Map());

  useEffect(() => {
    const fetchMatchedDevices = async () => {
      const matchMap = await getMatchedDevices(report.reported_devices);
      setMatchMap(matchMap);
    };
    fetchMatchedDevices();
  }, [report]);

  return (
    <>
      {
        report.reported_devices.length > 0 && (
          <div className="mt-4">
            Reported Devices:
            {report.reported_devices.map(device => (
              <div
                className="px-4 mt-2"
                key={device.id}
              >
                <EditDeviceDisplay report={report} device={device} matchedDevices={matchMap.get(device.id)} />
              </div>
            ))}
          </div>
        )
      }
    </>
  );
}


interface EditReportProps {
  reportActionPromise: Promise<ActionResult<FullReport | null>>;
  sessionPromise: Promise<AuthSession | null>;
}

export default function EditReport({ reportActionPromise, sessionPromise }: EditReportProps) {
  const reportResult = use(reportActionPromise);
  const session = use(sessionPromise);

  const statusOptions = Object.values(report_status).map((value) => ({
    value,
    label: value.replace(/_/g, " "),
  }));

  const filteredStatusOptions = statusOptions.filter(
    (option) =>
      option.value === report_status.pending ||
      option.value === report_status.withdrawn
  );

  const [showWithdrawnMessage, setShowWithdrawnMessage] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    const formData = new FormData(event.currentTarget);
    const result = await updateReportStatus(formData);
    if (result.ok) {
      toast.success(result.data);
    } else {
      toast.error(result.error);
    }
    setLoading(false);
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (e.target.value === report_status.withdrawn) {
      setShowWithdrawnMessage(true);
    } else {
      setShowWithdrawnMessage(false);
    }
  };

  if (!reportResult.ok) {
    return <div>{reportResult.error}</div>;
  }

  const report = reportResult.data;

  if (!report) {
    return <div>Report not found</div>;
  }

  if (!session || !session.user || session.user.id !== report.user_id) {
    return <div>Not authorized to edit this report</div>;
  }

  if (report.status !== report_status.pending) {
    return <div>Cannot edit a report with status {report.status.split("_").join(" ")}</div>;
  }

  return (
    <>
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-3 gap-2 mt-4 w-fit">
          <div className="font-bold">
            Status:
          </div>
          <div className="col-span-2">
            <select
              name="newStatus"
              defaultValue={report.status}
              onChange={(e) => { handleStatusChange(e) }}
            >
              {filteredStatusOptions.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <input type="hidden" name="reportId" value={report.id.toString()} />
            <input type="hidden" name="userId" value={report.user_id} />
            {showWithdrawnMessage && (
              <div className="mt-2 w-80 h-20">
                <textarea
                  name="withdrawnNote"
                  placeholder="Provide a reason for withdrawing the report"
                  className="w-full h-full"
                />
              </div>
            )}
          </div>
          <div className="font-bold">
            Reported by:
          </div>
          <div className="col-span-2">
            {report.user.email}
          </div>
          <div className="font-bold">
            Created At:
          </div>
          <div className="col-span-2">
            {report.created_at.toLocaleString()}
          </div>
          <div className="font-bold">
            Updated At:
          </div>
          <div className="col-span-2">
            {report.updated_at.toLocaleString()}
          </div>
          <div className="font-bold">
            Reason:
          </div>
          <div className="col-span-2">
            <textarea
              name="reason"
              defaultValue={report.reason}
              className="w-80 h-20"
            />
          </div>
          {report.withdrawn_at && (
            <>
              <div className="font-bold">
                Withdrawn At:
              </div>
              <div className="col-span-2">
                {report.withdrawn_at.toLocaleString()}
              </div>
            </>
          )}
          {report.withdrawn_note && (
            <>
              <div className="font-bold">
                Withdrawn Note:
              </div>
              <div className="col-span-2">
                {report.withdrawn_note}
              </div>
            </>
          )}
          <div className="col-span-3">
            <Button type="submit" disabled={loading}>
              {loading && <LoadingSpinner />}
              Update Status or Reason
            </Button>
          </div>
        </div>
      </form>
      <>
        {report.sources.length > 0 && (
          <div className="mt-4">
            <div className="font-bold">
              Sources:
            </div>
            {report.sources.map((source, index) => (
              <div
                className="px-4 mt-1"
                key={source.id}
              >
                <EditSourceDisplay index={index} source={source} userId={report.user_id} />
              </div>
            ))}
          </div>
        )}
      </>
      <Suspense fallback={<div className="px-4 mt-2">Loading devices...</div>}>
        <EditDevices report={report} />
      </Suspense>
    </>
  );
}