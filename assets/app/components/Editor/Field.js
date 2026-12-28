import { memo } from "@wordpress/element";
import FieldPreview from "./FieldPreview";
import FieldSettings from './FieldSettings';
import { areFieldPropsEqual } from "../../functions";

const Field = ( { field, parent = '', ...fieldActions } ) => field.type && (
	<>
		<FieldPreview field={ field } parent={ parent } { ...fieldActions } />
		<FieldSettings field={ field } parent={ parent } { ...fieldActions } />
	</>
);

export default memo( Field, areFieldPropsEqual );
