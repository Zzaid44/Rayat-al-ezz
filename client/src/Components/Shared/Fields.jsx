import { TextField, Button } from "@mui/material";
export function Fields({ fields }) {
  return fields.map((field) => {
    const [name, label, type = "text", value = "", options] = field;
    return options ? (
      <label key={name}>
        {label}
        <select required name={name} defaultValue={value}>
          <option value="" disabled>
            Choose
          </option>
          {options.map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      </label>
    ) : (
      <TextField
        key={name}
        required
        name={name}
        label={label}
        defaultValue={value}
        type={type}
        size="small"
        multiline={type === "textarea"}
        minRows={type === "textarea" ? 3 : undefined}
        slotProps={{
          inputLabel: { shrink: true },
          htmlInput:
            type === "number"
              ? {
                  min: name === "stock" ? 0 : 0.01,
                  step: name === "stock" ? 1 : 0.01,
                }
              : {},
        }}
      />
    );
  });
}
export function Submit({ children }) {
  return (
    <Button
      type="submit"
      variant="contained"
      sx={{ bgcolor: "#196659", textTransform: "none" }}
    >
      {children}
    </Button>
  );
}
