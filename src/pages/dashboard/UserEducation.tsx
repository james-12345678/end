import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { Plus, Trash2, Edit2 } from "lucide-react";

interface Education {
  id: string;
  educationId: string;
  educationLevel: string | number;
  startDate: string;
  endDate: string;
  description: string;
}

interface EnumOption {
  id: string;
  name: string;
}

// Map to store education level ID by name for quick lookup
let educationLevelMap: Record<string, string> = {};

const UserEducation = () => {
  const [educations, setEducations] = useState<Education[]>([]);
  const [educationLevels, setEducationLevels] = useState<EnumOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingEducationId, setEditingEducationId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    educationLevel: "",
    startDate: "",
    endDate: "",
    description: "",
  });

  // Fetch educations and education levels on mount
  useEffect(() => {
    fetchEducationLevels();
    fetchEducations();
  }, []);

  const fetchEducationLevels = async () => {
    try {
      console.log("Starting to fetch education levels from /api/enums/all-enums");
      const response = await apiFetch("/api/enums/all-enums");
      console.log("Response status:", response.status, "OK:", response.ok);

      if (response.ok) {
        const apiResponse = await response.json();
        console.log("Raw API response from /api/enums/all-enums:", apiResponse);

        let items: EnumOption[] = [];

        // The API returns: { Success: true, data: { EducationLevel: [...], ... } }
        if (apiResponse && typeof apiResponse === "object") {
          console.log("API response keys:", Object.keys(apiResponse));

          if (apiResponse.data && typeof apiResponse.data === "object") {
            console.log("Data object keys:", Object.keys(apiResponse.data));
            // Look for EducationLevel in the data object
            if (Array.isArray(apiResponse.data.EducationLevel)) {
              items = apiResponse.data.EducationLevel;
              console.log("Found EducationLevel array with length:", items.length);
            } else {
              console.warn("EducationLevel is not an array. Type:", typeof apiResponse.data.EducationLevel, "Value:", apiResponse.data.EducationLevel);
            }
          }
        }

        // Only update if we got valid items
        if (Array.isArray(items) && items.length > 0) {
          console.log("Education levels successfully fetched:", items);
          setEducationLevels(items);
          // Build a map for quick lookup from name to ID
          items.forEach((item) => {
            educationLevelMap[item.name] = item.id;
          });
        } else {
          console.warn("No education levels found in API response. items=", items);
          setEducationLevels([]);
        }
      } else {
        const errorText = await response.text().catch(() => "");
        console.error("Failed to fetch education levels, status:", response.status, "Error:", errorText);
      }
    } catch (error) {
      console.error("Error fetching education levels:", error);
    }
  };

  const fetchEducations = async () => {
    try {
      setLoading(true);
      const response = await apiFetch("/api/Users/education/all-education");
      if (response.ok) {
        const data = await response.json();
        const items = Array.isArray(data) ? data : data.data || [];
        // Use the actual ID from the API - don't generate fake ones
        const itemsWithIds = items.map((item: any) => ({
          ...item,
          // Preserve the actual ID from API
          id: item.id || item.educationId || item.educationLevelId,
          educationId: item.educationId,
        }));
        setEducations(itemsWithIds);
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch educations",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error fetching educations:", error);
      toast({
        title: "Error",
        description: "Failed to fetch educations",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddClick = () => {
    setEditingId(null);
    setEditingEducationId(null);
    setFormData({
      educationLevel: "",
      startDate: "",
      endDate: "",
      description: "",
    });
    setShowDialog(true);
  };

  const handleEditClick = (education: Education) => {
    setEditingId(education.id);
    setEditingEducationId(education.educationId);
    // Find the name for this education level ID
    const levelName = educationLevels.find(
      (level) => level.id === String(education.educationLevel)
    )?.name || String(education.educationLevel);
    setFormData({
      educationLevel: levelName,
      startDate: education.startDate ? education.startDate.split("T")[0] : "",
      endDate: education.endDate ? education.endDate.split("T")[0] : "",
      description: education.description || "",
    });
    setShowDialog(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this education?")) return;

    try {
      const response = await apiFetch(
        `/api/Users/education/${id}`,
        { method: "DELETE" }
      );

      // Check if it's a success status (2xx) or if the API returned an error message
      if (response.ok || response.status === 200 || response.status === 204) {
        setEducations(educations.filter((e) => e.id !== id));
        toast({
          title: "Success",
          description: "Education deleted successfully",
        });
      } else {
        let errorMessage = "Failed to delete education";
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch (parseError) {
          // Response is not JSON, try to get text
          try {
            const textResponse = await response.text();
            if (textResponse && textResponse !== "xhr error") {
              errorMessage = textResponse;
            }
          } catch (e) {
            // Couldn't parse response
          }
        }
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error deleting education:", error);
      toast({
        title: "Error",
        description: "Failed to delete education",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async () => {
    if (
      !formData.educationLevel ||
      !formData.startDate ||
      !formData.endDate ||
      !formData.description
    ) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    try {
      // Convert education level name to ID
      const educationLevelId = educationLevelMap[formData.educationLevel] || formData.educationLevel;

      const payload = {
        educationLevel: educationLevelId,
        startDate: new Date(formData.startDate).toISOString(),
        endDate: new Date(formData.endDate).toISOString(),
        description: formData.description,
      };

      if (editingId) {
        // Update existing
        const response = await apiFetch(
          `/api/Users/education/${editingEducationId}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );

        if (response.ok) {
          // Try to parse response, but it may not have a body
          let updated: any = null;
          try {
            updated = await response.json();
          } catch (e) {
            // No JSON response body, use the form data instead
            updated = payload;
          }

          // Update the education with new data, preserving the actual ID
          const itemWithId = {
            ...educations.find((e) => e.id === editingId),
            ...updated,
            id: updated.id || updated.educationId || updated.educationLevelId || editingId,
            educationId: updated.educationId || editingEducationId,
          };
          setEducations(
            educations.map((e) => (e.id === editingId ? itemWithId : e))
          );
          toast({
            title: "Success",
            description: "Education updated successfully",
          });
          setShowDialog(false);
        } else {
          let errorMessage = "Failed to update education";
          try {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
          } catch (e) {
            // Response is not JSON
          }
          toast({
            title: "Error",
            description: errorMessage,
            variant: "destructive",
          });
        }
      } else {
        // Create new
        const response = await apiFetch(
          "/api/Users/education/add-education",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );

        if (response.ok) {
          const created = await response.json();
          // Use the actual ID from API response
          const itemWithId = {
            ...created,
            id: created.id || created.educationId || created.educationLevelId,
            educationId: created.educationId,
          };
          setEducations([...educations, itemWithId]);
          toast({
            title: "Success",
            description: "Education added successfully",
          });
          setShowDialog(false);
        } else {
          let errorMessage = "Failed to add education";
          try {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
          } catch (e) {
            // Response is not JSON
          }
          toast({
            title: "Error",
            description: errorMessage,
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error("Error submitting education:", error);
      toast({
        title: "Error",
        description: "Failed to submit education",
        variant: "destructive",
      });
    }
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-logo-teal border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-foreground">Education</h1>
        <Button
          onClick={handleAddClick}
          className="bg-logo-teal hover:bg-logo-teal/90 text-white"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Education
        </Button>
      </div>

      {educations.length === 0 ? (
        <Card>
          <CardContent className="pt-12 pb-12 text-center">
            <p className="text-muted-foreground mb-4">No education records yet</p>
            <Button
              onClick={handleAddClick}
              variant="outline"
              className="text-logo-teal border-logo-teal hover:bg-logo-teal/10"
            >
              Add Your First Education
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {educations.map((education) => {
            const levelName = educationLevels.find(
              (level) => level.id === String(education.educationLevel)
            )?.name || education.educationLevel;

            return (
            <Card key={education.id} className="border-logo-teal/20">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">
                      {levelName}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {new Date(education.startDate).toLocaleDateString()} -{" "}
                      {new Date(education.endDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEditClick(education)}
                      className="text-blue-600 border-blue-200 hover:bg-blue-50"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(education.id)}
                      className="text-red-600 border-red-200 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-foreground">{education.description}</p>
              </CardContent>
            </Card>
            );
          })}
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Update Education" : "Add Education"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Update your education details"
                : "Add a new education entry"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground">
                Education Level
              </label>
              <Select value={formData.educationLevel} onValueChange={(value) =>
                setFormData({ ...formData, educationLevel: value })
              }>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select education level" />
                </SelectTrigger>
                <SelectContent>
                  {Array.isArray(educationLevels) && educationLevels.map((level, index) => (
                    <SelectItem key={`${level.id}-${index}`} value={level.name}>
                      {level.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium text-foreground">
                Start Date
              </label>
              <Input
                type="date"
                value={formData.startDate}
                onChange={(e) =>
                  setFormData({ ...formData, startDate: e.target.value })
                }
                className="mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-foreground">
                End Date
              </label>
              <Input
                type="date"
                value={formData.endDate}
                onChange={(e) =>
                  setFormData({ ...formData, endDate: e.target.value })
                }
                className="mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-foreground">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Describe your education"
                className="w-full mt-1 px-3 py-2 border border-input rounded-md bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-logo-teal"
                rows={4}
              />
            </div>

            <div className="flex gap-3 justify-end pt-4">
              <Button
                variant="outline"
                onClick={() => setShowDialog(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                className="bg-logo-teal hover:bg-logo-teal/90 text-white"
              >
                {editingId ? "Update" : "Add"} Education
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UserEducation;
